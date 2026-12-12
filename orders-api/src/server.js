import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import multer from "multer";
import {
  ADMIN_PASSWORD,
  ADMIN_SESSION_SECRET,
  ALLOWED_ORIGINS,
  FRAME_SIZE_MAP,
  FRAME_SIZES,
  HOST,
  MAX_RECEIPT_BYTES,
  PORT,
  RECEIPTS_DIR,
  VALID_STATUSES,
  normalizePhoneDigits,
} from "./config.js";
import { buildPublicOrder, buildReceiptOrder, createOrderStore } from "./db.js";
import {
  buildAdminCookie,
  buildClearAdminCookie,
  checkLoginRateLimit,
  createAdminSessionToken,
  isAdminRequest,
  requireAdmin,
  resetLoginRateLimit,
  verifyAdminPassword,
} from "./auth.js";

fs.mkdirSync(RECEIPTS_DIR, { recursive: true });

function detectFileSignature(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: ".png" };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }
  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { mime: "application/pdf", ext: ".pdf" };
  }
  return null;
}

function safeResolveReceiptPath(filename) {
  if (!filename || /[\\/:]/.test(filename) || filename.includes("..")) {
    return null;
  }
  const baseDir = path.resolve(RECEIPTS_DIR);
  const fullPath = path.resolve(baseDir, filename);
  if (!fullPath.startsWith(baseDir + path.sep)) {
    return null;
  }
  return fullPath;
}

function escapeCsvCell(value) {
  let str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function sanitizeText(value, maxLength) {
  return String(value ?? "").trim().slice(0, maxLength);
}

function parsePositiveIntId(raw) {
  const str = String(raw ?? "").trim();
  if (!/^[1-9]\d*$/.test(str)) return null;
  const parsed = Number(str);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function receiptOrderCode(value) {
  const code = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s*-\s*|\s+/g, "-");
  return /^[A-Z0-9]+-[A-Z0-9]+$/.test(code) ? code : null;
}

function resolveReceiptAccess(order, rawWhatsappNumber) {
  if (!order) {
    return { ok: false, status: 404, message: "Order not found. Please check your Order ID." };
  }

  const phoneInput = sanitizeText(rawWhatsappNumber, 32);
  if (phoneInput) {
    if (normalizePhoneDigits(phoneInput) === order.whatsappNormalized) {
      return { ok: true, access: "verified" };
    }
    return {
      ok: false,
      status: 403,
      message: "WhatsApp number does not match this Order ID.",
    };
  }

  return { ok: true, access: "order-code" };
}

function createIpRateLimiter({ windowMs, maxRequests, message }) {
  const buckets = new Map();
  return (req, res, next) => {
    const key = req.ip || "local";
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (buckets.size > 2000) {
      for (const [ip, item] of buckets.entries()) {
        if (now > item.resetAt) buckets.delete(ip);
      }
    }
    if (entry.count > maxRequests) {
      res.status(429).json({ message });
      return;
    }
    next();
  };
}

const lookupRateLimit = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  message: "Too many order checks. Please wait a few minutes and try again.",
});

const receiptUploadRateLimit = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: "Too many upload attempts. Please wait a few minutes and try again.",
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RECEIPT_BYTES,
    files: 1,
  },
});

const store = await createOrderStore();

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (
        ALLOWED_ORIGINS.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "64kb" }));

app.get("/api/orders/health", async (_req, res) => {
  try {
    await store.ping();
    res.json({ ok: true, engine: store.engine });
  } catch {
    res.status(503).json({ ok: false, message: "Database unavailable" });
  }
});

app.get("/api/orders/config", (_req, res) => {
  res.json({ frameSizes: FRAME_SIZES });
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const fullName = sanitizeText(req.body?.fullName, 160);
    const parentName = sanitizeText(req.body?.parentName, 160);
    const whatsappNumber = sanitizeText(req.body?.whatsappNumber, 32);
    const address = sanitizeText(req.body?.address, 400);
    const studentClass = sanitizeText(req.body?.studentClass, 100);

    if (fullName.length < 2) {
      res.status(400).json({ message: "Please enter the student's full name." });
      return;
    }
    if (parentName.length < 2) {
      res.status(400).json({ message: "Please enter the parent's name." });
      return;
    }
    const whatsappNormalized = normalizePhoneDigits(whatsappNumber);
    if (whatsappNormalized.length < 9) {
      res.status(400).json({ message: "Please enter a valid WhatsApp number." });
      return;
    }
    if (address.length < 3) {
      res.status(400).json({ message: "Please enter the address." });
      return;
    }

    const rawItems =
      Array.isArray(req.body?.items) && req.body.items.length > 0
        ? req.body.items
        : [
            {
              frameSizeId: req.body?.frameSizeId,
              imageCount: req.body?.imageCount,
              note: req.body?.note,
            },
          ];

    if (rawItems.length > 10) {
      res.status(400).json({ message: "You can add up to 10 frame rows per order." });
      return;
    }

    const normalizedItems = [];
    let totalImageCount = 0;
    let totalAmount = 0;

    for (const rawItem of rawItems) {
      const frameSizeId = sanitizeText(rawItem?.frameSizeId, 20);
      const imageCount = Number.parseInt(String(rawItem?.imageCount ?? ""), 10);
      const note = sanitizeText(rawItem?.note, 250);
      const frame = FRAME_SIZE_MAP.get(frameSizeId);
      if (!frame) {
        res.status(400).json({ message: "Please select a valid frame size for every frame." });
        return;
      }
      if (!Number.isFinite(imageCount) || imageCount < 1 || imageCount > 50) {
        res.status(400).json({ message: "Image count must be between 1 and 50." });
        return;
      }
      const subtotal = frame.price * imageCount;
      totalImageCount += imageCount;
      totalAmount += subtotal;
      normalizedItems.push({
        frameSizeId: frame.id,
        frameSizeLabel: frame.label,
        imageCount,
        unitPrice: frame.price,
        subtotal,
        note,
      });
    }

    if (totalImageCount > 100) {
      res.status(400).json({ message: "Total image count per order cannot exceed 100." });
      return;
    }

    const halfPaymentAmount = Math.ceil(totalAmount / 2);
    const primaryItem = normalizedItems[0];
    const summaryFrameSizeId = normalizedItems.length === 1 ? primaryItem.frameSizeId : "multi";
    const summaryFrameSizeLabel =
      normalizedItems.length === 1
        ? primaryItem.frameSizeLabel
        : normalizedItems
            .map((item) => `${item.frameSizeLabel.replace(/\s*inches$/i, "")} × ${item.imageCount}`)
            .join(", ");

    const created = await store.createOrder({
      fullName,
      parentName,
      whatsappNumber,
      whatsappNormalized,
      address,
      studentClass,
      frameSizeId: summaryFrameSizeId,
      frameSizeLabel: summaryFrameSizeLabel,
      imageCount: totalImageCount,
      unitPrice: primaryItem.unitPrice,
      totalAmount,
      halfPaymentAmount,
      orderItemsJson: JSON.stringify(normalizedItems),
    });

    res.status(201).json({ order: buildPublicOrder(created) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders/:orderCode/lookup", lookupRateLimit, async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const orderCode = receiptOrderCode(req.params.orderCode);
    if (!orderCode) {
      res.status(400).json({ message: "Enter a valid Order ID." });
      return;
    }

    const existing = await store.findByOrderCode(orderCode);
    const accessResult = resolveReceiptAccess(existing, req.body?.whatsappNumber);
    if (!accessResult.ok) {
      res.status(accessResult.status).json({ message: accessResult.message });
      return;
    }

    const isVerified = accessResult.access === "verified";
    res.json({
      order: {
        ...(isVerified ? buildPublicOrder(existing) : buildReceiptOrder(existing)),
        verified: isVerified,
        canReplaceReceipt: isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/orders/:orderCode/receipt",
  (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  },
  receiptUploadRateLimit,
  upload.single("receipt"),
  async (req, res, next) => {
    try {
      const orderCode = receiptOrderCode(req.params.orderCode);
      if (!orderCode) {
        res.status(400).json({ message: "Enter a valid Order ID." });
        return;
      }

      if (!req.file || !req.file.buffer?.length) {
        res.status(400).json({ message: "Please select a bank receipt image or PDF." });
        return;
      }

      const detected = detectFileSignature(req.file.buffer);
      if (!detected) {
        res.status(400).json({
          message: "Unsupported file format. Please upload a JPG, PNG, WebP, or PDF receipt.",
        });
        return;
      }

      const existing = await store.findByOrderCode(orderCode);
      const accessResult = resolveReceiptAccess(existing, req.body?.whatsappNumber);
      if (!accessResult.ok) {
        res.status(accessResult.status).json({ message: accessResult.message });
        return;
      }

      const isVerified = accessResult.access === "verified";
      if (!isVerified && (existing.hasReceipt || existing.status !== "PENDING")) {
        res.status(409).json({
          message:
            "This order already has a receipt or is closed. Verify your WhatsApp number to replace the receipt or contact us on WhatsApp.",
        });
        return;
      }

      const storedFilename = `${existing.orderCode.toLowerCase()}-${Date.now()}-${crypto
        .randomBytes(4)
        .toString("hex")}${detected.ext}`;
      const targetPath = safeResolveReceiptPath(storedFilename);
      if (!targetPath) {
        res.status(500).json({ message: "Invalid storage path." });
        return;
      }

      await fs.promises.writeFile(targetPath, req.file.buffer, { flag: "wx" });
      const originalName = sanitizeText(req.file.originalname || storedFilename, 200);
      const updated = await store.attachReceipt(existing.id, {
        filename: storedFilename,
        originalName,
        mimeType: detected.mime,
        previousFilename: existing.receiptFilename,
        pendingOnly: !isVerified,
      });

      if (!updated) {
        await fs.promises.unlink(targetPath).catch(() => {});
        res.status(409).json({ message: "The order changed during upload. Find the order again before retrying." });
        return;
      }

      if (existing.receiptFilename && existing.receiptFilename !== storedFilename) {
        const oldPath = safeResolveReceiptPath(existing.receiptFilename);
        if (oldPath) {
          fs.promises.unlink(oldPath).catch(() => {});
        }
      }

      res.json({
        message: "Payment receipt uploaded successfully.",
        order: {
          ...(isVerified ? buildPublicOrder(updated) : buildReceiptOrder(updated)),
          verified: isVerified,
          canReplaceReceipt: isVerified,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

app.use("/api/orders/admin", (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

app.post("/api/orders/admin/login", (req, res) => {
  const clientIp = req.ip || "local";
  if (!checkLoginRateLimit(clientIp)) {
    res
      .status(429)
      .json({ message: "Too many login attempts. Please wait 15 minutes and try again." });
    return;
  }

  const password = String(req.body?.password || "");
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ message: "Invalid admin password." });
    return;
  }

  resetLoginRateLimit(clientIp);
  const token = createAdminSessionToken();
  res.setHeader("Set-Cookie", buildAdminCookie(token));
  res.json({ authenticated: true, engine: store.engine });
});

app.post("/api/orders/admin/logout", (_req, res) => {
  res.setHeader("Set-Cookie", buildClearAdminCookie());
  res.json({ authenticated: false });
});

app.get("/api/orders/admin/session", (req, res) => {
  res.json({ authenticated: isAdminRequest(req), engine: store.engine });
});

app.get("/api/orders/admin/list", requireAdmin, async (req, res, next) => {
  try {
    const search = sanitizeText(req.query.search, 120);
    const status = sanitizeText(req.query.status, 32);
    const studentClass = sanitizeText(req.query.studentClass, 100);

    const [orders, stats] = await Promise.all([
      store.listOrders({
        search,
        status,
        studentClass,
        deleted: req.query.deleted === "1",
        photoConfirmed: req.query.photoConfirmed === "1",
        photoEdited: req.query.photoEdited === "1",
      }),
      store.getStats(),
    ]);

    res.json({
      orders,
      stats,
      engine: store.engine,
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/orders/admin/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ message: "Invalid order ID." });
      return;
    }

    const status =
      req.body?.status !== undefined ? sanitizeText(req.body.status, 32) : undefined;
    const adminNotes =
      req.body?.adminNotes !== undefined ? sanitizeText(req.body.adminNotes, 1000) : undefined;
    const photoConfirmed = req.body?.photoConfirmed;
    const photoEdited = req.body?.photoEdited;
    const itemNotes = req.body?.itemNotes;

    if (status !== undefined && !VALID_STATUSES.has(status)) {
      res.status(400).json({ message: "Invalid order status." });
      return;
    }
    if (photoConfirmed !== undefined && typeof photoConfirmed !== "boolean") {
      res.status(400).json({ message: "Invalid photoConfirmed flag." });
      return;
    }
    if (photoEdited !== undefined && typeof photoEdited !== "boolean") {
      res.status(400).json({ message: "Invalid photoEdited flag." });
      return;
    }

    let orderItemsJson;
    if (itemNotes !== undefined) {
      if (!Array.isArray(itemNotes)) {
        res.status(400).json({ message: "Invalid frame notes format." });
        return;
      }
      const existing = await store.findById(id);
      if (!existing || existing.deletedAt) {
        res.status(404).json({ message: "Order not found." });
        return;
      }
      const updatedItems = existing.items.map((item, idx) => ({
        ...item,
        note: idx < itemNotes.length ? sanitizeText(itemNotes[idx], 250) : item.note,
      }));
      orderItemsJson = JSON.stringify(updatedItems);
    }

    const updated = await store.updateOrderStatus(id, {
      status,
      adminNotes,
      photoConfirmed,
      photoEdited,
      orderItemsJson,
    });
    if (!updated) {
      res.status(404).json({ message: "Order not found." });
      return;
    }

    res.json({ order: updated });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/orders/admin/:id/deletion", requireAdmin, async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const deleted = req.body?.deleted;
    if (!id || typeof deleted !== "boolean") {
      res.status(400).json({ message: "A valid order ID and deletion state are required." });
      return;
    }

    const order = await store.setOrderDeleted(id, deleted);
    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }

    res.json({ order });
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/admin/:id/receipt", requireAdmin, async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ message: "Invalid order ID." });
      return;
    }

    const order = await store.findById(id);
    if (!order || !order.receiptFilename) {
      res.status(404).json({ message: "No receipt uploaded for this order." });
      return;
    }

    const fullPath = safeResolveReceiptPath(order.receiptFilename);
    if (!fullPath || !fs.existsSync(fullPath)) {
      res.status(404).json({ message: "Receipt file not found on storage." });
      return;
    }

    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'self'");
    res.setHeader("Content-Type", order.receiptMimeType || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${order.orderCode}-receipt${path.extname(fullPath)}"`
    );
    res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/admin/export.csv", requireAdmin, async (req, res, next) => {
  try {
    const search = sanitizeText(req.query.search, 120);
    const status = sanitizeText(req.query.status, 32);
    const studentClass = sanitizeText(req.query.studentClass, 100);
    const orders = await store.listOrders({
      search,
      status,
      studentClass,
      photoConfirmed: req.query.photoConfirmed === "1",
      photoEdited: req.query.photoEdited === "1",
    });

    const headers = [
      "Order ID",
      "Student Full Name",
      "Parent Name",
      "WhatsApp Number",
      "Class",
      "Address",
      "Frame Size",
      "Image Count",
      "Frame Notes",
      "Total Amount (LKR)",
      "Half Payment 50% (LKR)",
      "Received Amount (LKR)",
      "Status",
      "Photo Confirmed",
      "Photo Edited",
      "Receipt Uploaded",
      "Admin Notes",
      "Created At",
    ];

    const lines = [headers.map(escapeCsvCell).join(",")];
    for (const order of orders) {
      const frameNotesText = (order.items || [])
        .map((item, idx) =>
          item.note
            ? order.items.length > 1
              ? `F${idx + 1} (${item.frameSizeLabel}): ${item.note}`
              : item.note
            : ""
        )
        .filter(Boolean)
        .join(" | ");
      lines.push(
        [
          order.orderCode,
          order.fullName,
          order.parentName,
          order.whatsappNumber,
          order.studentClass,
          order.address,
          order.frameSizeLabel,
          order.imageCount,
          frameNotesText,
          order.totalAmount,
          order.halfPaymentAmount,
          order.receivedAmount,
          order.status,
          order.photoConfirmed ? "Yes" : "No",
          order.photoEdited ? "Yes" : "No",
          order.hasReceipt ? "Yes" : "No",
          order.adminNotes,
          order.createdAt,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="concert-orders-${stamp}.csv"`
    );
    res.send("\uFEFF" + lines.join("\r\n"));
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ message: "Receipt file is too large. Maximum size is 8 MB." });
      return;
    }
    res.status(400).json({ message: error.message || "File upload error." });
    return;
  }
  if (error?.message === "CORS origin not allowed") {
    res.status(403).json({ message: "Origin not allowed." });
    return;
  }
  console.error("[orders-api] Error:", error);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

const server = app.listen(PORT, HOST, () => {
  console.log(
    `[orders-api] Listening on http://${HOST}:${PORT} (db=${store.engine}, receipts=${RECEIPTS_DIR})`
  );
  if (ADMIN_PASSWORD === "nuranova-admin-2026") {
    console.warn(
      "[orders-api] Using default dev ADMIN_PASSWORD (nuranova-admin-2026). Set ADMIN_PASSWORD in orders-api/.env for VPS!"
    );
  }
  if (ADMIN_SESSION_SECRET.startsWith("dev-only-")) {
    console.warn(
      "[orders-api] Using default dev ADMIN_SESSION_SECRET. Set ADMIN_SESSION_SECRET in orders-api/.env for VPS!"
    );
  }
});

async function shutdown() {
  server.close(async () => {
    await store.close().catch(() => {});
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
