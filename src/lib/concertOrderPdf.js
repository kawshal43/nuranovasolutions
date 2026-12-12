import { jsPDF } from "jspdf";
import {
  CONCERT_BANK,
  CONCERT_EVENT,
  CONCERT_WHATSAPP,
  formatLkr,
  getOrderItems,
} from "../data/concertOrders";

const loadedImages = new Map();

function loadImageElement(url) {
  if (loadedImages.has(url)) {
    return Promise.resolve(loadedImages.get(url));
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImages.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function ensureSinhalaFontReady() {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('400 26px "Noto Sans Sinhala"'),
        document.fonts.load('600 26px "Noto Sans Sinhala"'),
        document.fonts.load('700 26px "Noto Sans Sinhala"'),
        document.fonts.load('700 28px "Plus Jakarta Sans"'),
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Fallback to OS Sinhala font (Nirmala UI / Iskoola Pota / Noto)
  }
}

function formatDateTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString("en-GB");
  }
  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const paragraphs = String(text ?? "-").split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines.length ? lines : ["-"];
}

const FONT_STACK =
  '"Plus Jakarta Sans", "Noto Sans Sinhala", "Nirmala UI", "Iskoola Pota", Arial, sans-serif';

export async function downloadConcertOrderPdf(order) {
  await ensureSinhalaFontReady();

  const [preschoolImg, photographerImg] = await Promise.all([
    loadImageElement(CONCERT_EVENT.preschoolLogo),
    loadImageElement(CONCERT_EVENT.photographerLogo),
  ]);

  // Crisp 200-DPI A4 canvas (210mm x 297mm -> 1654 x 2339 px)
  // Expands cleanly if a multi-frame order needs extra height.
  const W = 1654;
  const BASE_H = 2339;
  const M = 105;
  const CW = W - M * 2;

  const orderItems = getOrderItems(order);
  const isMultiFrame = orderItems.length > 1;

  const detailRows = [
    ["Student Full Name", String(order.fullName || "-")],
    ["Parent Name", String(order.parentName || "-")],
    ["WhatsApp Number", String(order.whatsappNumber || "-")],
    ["Address", String(order.address || "-")],
  ];

  if (isMultiFrame) {
    orderItems.forEach((item, idx) => {
      const noteText = item.note ? `\nNote: ${item.note}` : "";
      detailRows.push([
        `Frame ${idx + 1}`,
        `${item.frameSizeLabel} × ${item.imageCount} (${formatLkr(item.subtotal)})${noteText}`,
      ]);
    });
    detailRows.push([
      "Total Images",
      `${order.imageCount} ${order.imageCount === 1 ? "photo" : "photos"}`,
    ]);
  } else {
    const single = orderItems[0];
    detailRows.push(["Frame Size", String(single?.frameSizeLabel || order.frameSizeLabel || "-")]);
    detailRows.push([
      "Image Count",
      `${order.imageCount} ${order.imageCount === 1 ? "photo" : "photos"}`,
    ]);
    if (single?.note) {
      detailRows.push(["Photo Note", single.note]);
    }
  }

  const labelW = 420;
  const valueMaxW = CW - labelW - 56;
  const lineHeight = 35;

  const guideTitle = "Order එක Confirm කරගන්නා ආකාරය (වැදගත් උපදෙස්):";
  const guideSteps = [
    `1. ඔබේ Order එක confirm කරගැනීමට මුළු මුදලින් 50% (Half Payment: ${formatLkr(
      order.halfPaymentAmount
    )}) ඉහත BOC බැංකු ගිණුමට තැන්පත් කරන්න.`,
    `2. මුදල් ගෙවූ පසු Bank Receipt / Screenshot එක ඔබේ Order ID (${order.orderCode}) සමඟ WhatsApp (${CONCERT_WHATSAPP.display}) අංකයට එවන්න — නැතහොත් nuranova.lk/payment හි "Upload Payment Receipt" වෙතින් Upload කරන්න.`,
    "3. ඔබේ ඡායාරූපය ලබා ගන්නා තෙක් මෙම PDF පත්‍රිකාව සහ Order ID එක සුරක්ෂිතව තබා ගන්න.",
  ];

  // Measure dynamic layout height so multi-frame orders never overlap the footer
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  mctx.font = `600 26px ${FONT_STACK}`;
  const measuredDetails = detailRows.map(([label, value]) => {
    const wrapped = wrapCanvasText(mctx, value, valueMaxW);
    const rowH = Math.max(60, wrapped.length * lineHeight + 24);
    return { label, wrapped, rowH };
  });
  const detailTableH = measuredDetails.reduce((sum, item) => sum + item.rowH, 0);

  const summaryRowsCount = isMultiFrame ? orderItems.length : 2;
  const summaryH = 22 + summaryRowsCount * 44 + 148;
  const bankH = 204;

  mctx.font = `500 24px ${FONT_STACK}`;
  const guideTextMaxW = CW - 60;
  const wrappedSteps = guideSteps.map((s) => wrapCanvasText(mctx, s, guideTextMaxW));
  const totalStepLines = wrappedSteps.reduce((sum, arr) => sum + arr.length, 0);
  const guideBoxH = 80 + totalStepLines * 36 + guideSteps.length * 12;

  const contentBottomY =
    80 + 205 + 30 + 176 + 40 + 44 + detailTableH + 38 + 42 + summaryH + 38 + 42 + bankH + 36 + guideBoxH;
  const H = Math.max(BASE_H, contentBottomY + 135);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // White paper background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Top navy & gold bands
  ctx.fillStyle = "#0f294a";
  ctx.fillRect(0, 0, W, 42);
  ctx.fillStyle = "#d4a234";
  ctx.fillRect(0, 42, W, 11);

  // Header logos (Left: Ran Samanala 1:1, Right: Photographer 1024x548)
  let y = 80;
  if (preschoolImg) {
    ctx.drawImage(preschoolImg, M, y, 185, 185);
  }
  if (photographerImg) {
    // 1024x548 -> 280 x 150 px
    ctx.drawImage(photographerImg, W - M - 280, y + 18, 280, 150);
  }

  // Header center title
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#0f294a";
  ctx.font = `800 38px ${FONT_STACK}`;
  ctx.fillText("RAN SAMANALA INTERNATIONAL", W / 2, y + 20);

  ctx.fillStyle = "#475569";
  ctx.font = `600 26px ${FONT_STACK}`;
  ctx.fillText("PRESCHOOL & DAY CARE CENTER", W / 2, y + 72);

  ctx.fillStyle = "#b47d14";
  ctx.font = `700 28px ${FONT_STACK}`;
  ctx.fillText("Annual Concert Photography — Order Slip", W / 2, y + 118);

  y += 205;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(W - M, y);
  ctx.stroke();

  // Order ID Banner
  y += 30;
  const bannerH = 176;
  roundedRectPath(ctx, M, y, CW, bannerH, 22);
  ctx.fillStyle = "#0f294a";
  ctx.fill();
  ctx.strokeStyle = "#d4a234";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#fde047";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText("YOUR ORDER ID (මෙම අංකය සුරක්ෂිතව තබා ගන්න)", M + 38, y + 26);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 72px ${FONT_STACK}`;
  ctx.fillText(String(order.orderCode || "-"), M + 38, y + 66, CW * 0.55);

  ctx.textAlign = "right";
  ctx.fillStyle = "#cbd5e1";
  ctx.font = `600 21px ${FONT_STACK}`;
  ctx.fillText("ORDER DATE & TIME", W - M - 38, y + 28);

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 26px ${FONT_STACK}`;
  ctx.fillText(formatDateTime(order.createdAt), W - M - 38, y + 64);

  ctx.fillStyle = "#fde047";
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillText("Half Payment (50%) ගෙවා Order එක Confirm කරන්න", W - M - 38, y + 114);

  // Section 1: Student & Order Details Table
  y += bannerH + 40;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f294a";
  ctx.font = `800 30px ${FONT_STACK}`;
  ctx.fillText("Student & Order Details", M, y);

  y += 44;
  for (let i = 0; i < measuredDetails.length; i += 1) {
    const { label, wrapped, rowH } = measuredDetails[i];

    ctx.fillStyle = i % 2 === 0 ? "#f8fafc" : "#ffffff";
    ctx.fillRect(M, y, CW, rowH);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.strokeRect(M, y, CW, rowH);

    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = `700 25px ${FONT_STACK}`;
    ctx.fillText(label, M + 26, y + 17);

    ctx.fillStyle = "#0f172a";
    ctx.font = `600 26px ${FONT_STACK}`;
    wrapped.forEach((line, idx) => {
      ctx.fillText(line, M + labelW + 22, y + 17 + idx * lineHeight);
    });

    y += rowH;
  }

  // Section 2: Payment Summary Card
  y += 38;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f294a";
  ctx.font = `800 30px ${FONT_STACK}`;
  ctx.fillText("Payment Summary", M, y);

  y += 42;
  roundedRectPath(ctx, M, y, CW, summaryH, 16);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  let sy = y + 22;
  ctx.fillStyle = "#334155";
  ctx.font = `600 26px ${FONT_STACK}`;

  if (isMultiFrame) {
    orderItems.forEach((item, idx) => {
      ctx.textAlign = "left";
      ctx.fillText(
        `Frame ${idx + 1}: ${item.frameSizeLabel} × ${item.imageCount} (${formatLkr(item.unitPrice)} each)`,
        M + 30,
        sy
      );
      ctx.textAlign = "right";
      ctx.fillText(formatLkr(item.subtotal), W - M - 30, sy);
      sy += 44;
    });
  } else {
    const single = orderItems[0];
    ctx.textAlign = "left";
    ctx.fillText(`Frame Price (${single?.frameSizeLabel || order.frameSizeLabel})`, M + 30, sy);
    ctx.textAlign = "right";
    ctx.fillText(formatLkr(single?.unitPrice ?? order.unitPrice), W - M - 30, sy);
    sy += 44;

    ctx.textAlign = "left";
    ctx.fillText("Image Count", M + 30, sy);
    ctx.textAlign = "right";
    ctx.fillText(`× ${order.imageCount}`, W - M - 30, sy);
    sy += 44;
  }

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(M + 30, sy - 2);
  ctx.lineTo(W - M - 30, sy - 2);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 29px ${FONT_STACK}`;
  ctx.fillText("Total Price", M + 30, sy + 14);
  ctx.textAlign = "right";
  ctx.fillText(formatLkr(order.totalAmount), W - M - 30, sy + 14);

  // Highlighted 50% Half Payment Band
  const halfY = sy + 60;
  roundedRectPath(ctx, M + 14, halfY, CW - 28, 58, 12);
  ctx.fillStyle = "#fef3c7";
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#92400e";
  ctx.font = `700 25px ${FONT_STACK}`;
  ctx.fillText("Half Payment (50%) — Confirm කිරීමට ගෙවිය යුතු මුදල", M + 32, halfY + 16);
  ctx.textAlign = "right";
  ctx.font = `800 31px ${FONT_STACK}`;
  ctx.fillText(formatLkr(order.halfPaymentAmount), W - M - 32, halfY + 13);

  // Section 3: Bank Details Box
  y += summaryH + 38;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f294a";
  ctx.font = `800 30px ${FONT_STACK}`;
  ctx.fillText("Bank Account Details (මුදල් ගෙවීම සඳහා)", M, y);

  y += 42;
  roundedRectPath(ctx, M, y, CW, bankH, 16);
  ctx.fillStyle = "#eff6ff";
  ctx.fill();
  ctx.strokeStyle = "#93c5fd";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Left navy accent bar
  ctx.fillStyle = "#0f294a";
  ctx.fillRect(M, y, 16, bankH);

  const bankRows = [
    ["Bank", CONCERT_BANK.bankName],
    ["Branch", CONCERT_BANK.branch],
    ["Account Name", CONCERT_BANK.accountName],
    ["Account No.", CONCERT_BANK.accountNumber],
  ];

  let by = y + 22;
  for (const [bLabel, bVal] of bankRows) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#334155";
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(`${bLabel}:`, M + 44, by);

    ctx.fillStyle = "#0f294a";
    ctx.font = bLabel === "Account No." ? `800 32px ${FONT_STACK}` : `700 27px ${FONT_STACK}`;
    ctx.fillText(bVal, M + 310, bLabel === "Account No." ? by - 4 : by);
    by += 44;
  }

  // Section 4: Guidelines in clear Sinhala
  y += bankH + 36;
  roundedRectPath(ctx, M, y, CW, guideBoxH, 16);
  ctx.fillStyle = "#fffbeb";
  ctx.fill();
  ctx.strokeStyle = "#fcd34d";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f294a";
  ctx.font = `800 27px ${FONT_STACK}`;
  ctx.fillText(guideTitle, M + 30, y + 22);

  ctx.fillStyle = "#1e293b";
  ctx.font = `500 24px ${FONT_STACK}`;
  let gy = y + 70;
  for (const stepLines of wrappedSteps) {
    for (const line of stepLines) {
      ctx.fillText(line, M + 30, gy);
      gy += 36;
    }
    gy += 12;
  }

  // Bottom footer bar
  const footerY = H - 94;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(M, footerY);
  ctx.lineTo(W - M, footerY);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillText(
    `Ran Samanala Annual Concert Photography   |   WhatsApp: ${CONCERT_WHATSAPP.display}   |   Order ID: ${order.orderCode}`,
    W / 2,
    footerY + 24
  );

  // Export crisp A4 (or extended-height) PDF
  const imgData = canvas.toDataURL("image/jpeg", 0.92);
  const pageHeightMm = H === BASE_H ? 297 : Math.ceil((210 * H) / W);
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: H === BASE_H ? "a4" : [210, pageHeightMm],
  });
  doc.addImage(imgData, "JPEG", 0, 0, 210, pageHeightMm, undefined, "FAST");
  doc.save(`Order-${order.orderCode}.pdf`);
}
