import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import {
  DATA_DIR,
  DATABASE_URL,
  HAS_CUSTOM_SQLITE_PATH,
  ORDER_PREFIX,
  SQLITE_PATH,
} from "./config.js";

function computeReceivedAmount(status, totalAmount, halfPaymentAmount) {
  if (status === "HALF_PAID") return Number(halfPaymentAmount || 0);
  if (status === "FULL_PAID" || status === "DELIVERED") return Number(totalAmount || 0);
  return 0;
}

function parseOrderItems(row) {
  if (row.order_items_json) {
    try {
      const parsed = JSON.parse(row.order_items_json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => {
          const imageCount = Number(item.imageCount || 1);
          const unitPrice = Number(item.unitPrice || 0);
          return {
            frameSizeId: String(item.frameSizeId || row.frame_size_id || ""),
            frameSizeLabel: String(item.frameSizeLabel || row.frame_size_label || ""),
            imageCount,
            unitPrice,
            subtotal: Number(item.subtotal ?? unitPrice * imageCount),
            note: String(item.note || ""),
          };
        });
      }
    } catch {
      // Fallback to legacy single-frame columns below
    }
  }
  return [
    {
      frameSizeId: row.frame_size_id,
      frameSizeLabel: row.frame_size_label,
      imageCount: Number(row.image_count),
      unitPrice: Number(row.unit_price),
      subtotal: Number(row.total_amount),
      note: "",
    },
  ];
}

function mapRow(row) {
  if (!row) return null;
  const totalAmount = Number(row.total_amount);
  const halfPaymentAmount = Number(row.half_payment_amount);
  const items = parseOrderItems(row);
  return {
    id: Number(row.id),
    orderCode: row.order_code,
    fullName: row.full_name,
    parentName: row.parent_name,
    whatsappNumber: row.whatsapp_number,
    address: row.address,
    studentClass: row.student_class,
    frameSizeId: row.frame_size_id,
    frameSizeLabel: row.frame_size_label,
    imageCount: Number(row.image_count),
    unitPrice: Number(row.unit_price),
    totalAmount,
    halfPaymentAmount,
    receivedAmount: computeReceivedAmount(row.status, totalAmount, halfPaymentAmount),
    items,
    status: row.status,
    photoConfirmed: Boolean(row.photo_confirmed),
    photoEdited: Boolean(row.photo_edited),
    hasReceipt: Boolean(row.receipt_filename),
    receiptFilename: row.receipt_filename || null,
    receiptOriginalName: row.receipt_original_name || null,
    receiptMimeType: row.receipt_mime_type || null,
    receiptUploadedAt: row.receipt_uploaded_at
      ? new Date(row.receipt_uploaded_at).toISOString()
      : null,
    adminNotes: row.admin_notes || "",
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : null,
  };
}

function buildPublicOrder(order) {
  if (!order) return null;
  return {
    orderCode: order.orderCode,
    fullName: order.fullName,
    parentName: order.parentName,
    whatsappNumber: order.whatsappNumber,
    address: order.address,
    studentClass: order.studentClass,
    frameSizeId: order.frameSizeId,
    frameSizeLabel: order.frameSizeLabel,
    imageCount: order.imageCount,
    unitPrice: order.unitPrice,
    totalAmount: order.totalAmount,
    halfPaymentAmount: order.halfPaymentAmount,
    items: order.items,
    status: order.status,
    hasReceipt: order.hasReceipt,
    receiptOriginalName: order.receiptOriginalName,
    receiptUploadedAt: order.receiptUploadedAt,
    createdAt: order.createdAt,
  };
}

function buildReceiptOrder(order) {
  if (!order) return null;
  return {
    orderCode: order.orderCode,
    fullName: order.fullName,
    parentName: order.parentName,
    frameSizeLabel: order.frameSizeLabel,
    imageCount: order.imageCount,
    totalAmount: order.totalAmount,
    halfPaymentAmount: order.halfPaymentAmount,
    items: order.items,
    status: order.status,
    hasReceipt: order.hasReceipt,
  };
}

class PostgresStore {
  constructor(connectionString) {
    this.engine = "postgresql";
    this.pool = new pg.Pool({
      connectionString,
      max: 15,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS concert_orders (
        id BIGSERIAL PRIMARY KEY,
        order_code VARCHAR(32) UNIQUE NOT NULL,
        full_name VARCHAR(160) NOT NULL,
        parent_name VARCHAR(160) NOT NULL,
        whatsapp_number VARCHAR(32) NOT NULL,
        whatsapp_normalized VARCHAR(20) NOT NULL,
        address TEXT NOT NULL,
        student_class VARCHAR(100) NOT NULL,
        frame_size_id VARCHAR(20) NOT NULL,
        frame_size_label TEXT NOT NULL,
        image_count INTEGER NOT NULL,
        unit_price INTEGER NOT NULL,
        total_amount INTEGER NOT NULL,
        half_payment_amount INTEGER NOT NULL,
        order_items_json TEXT,
        status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
        photo_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
        photo_edited BOOLEAN NOT NULL DEFAULT FALSE,
        receipt_filename VARCHAR(255),
        receipt_original_name VARCHAR(255),
        receipt_mime_type VARCHAR(100),
        receipt_uploaded_at TIMESTAMPTZ,
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ
      );
      ALTER TABLE concert_orders ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
      ALTER TABLE concert_orders ADD COLUMN IF NOT EXISTS order_items_json TEXT;
      ALTER TABLE concert_orders ADD COLUMN IF NOT EXISTS photo_confirmed BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE concert_orders ADD COLUMN IF NOT EXISTS photo_edited BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE concert_orders ALTER COLUMN frame_size_label TYPE TEXT;
      CREATE INDEX IF NOT EXISTS idx_concert_orders_deleted_at ON concert_orders (deleted_at)
        WHERE deleted_at IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_concert_orders_status ON concert_orders (status);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_class ON concert_orders (student_class);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_created_at ON concert_orders (created_at DESC);
    `);
  }

  async createOrder(data) {
    const result = await this.pool.query(
      `
      WITH next_order AS (
        SELECT nextval(pg_get_serial_sequence('concert_orders', 'id')) AS id
      )
      INSERT INTO concert_orders (
        id, order_code, full_name, parent_name, whatsapp_number, whatsapp_normalized,
        address, student_class, frame_size_id, frame_size_label,
        image_count, unit_price, total_amount, half_payment_amount, order_items_json, status
      )
      SELECT id, $1::text || '-' || LPAD(id::text, GREATEST(3, LENGTH(id::text)), '0'),
        $2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'PENDING'
      FROM next_order
      RETURNING *
      `,
      [
        ORDER_PREFIX,
        data.fullName,
        data.parentName,
        data.whatsappNumber,
        data.whatsappNormalized,
        data.address,
        data.studentClass,
        data.frameSizeId,
        data.frameSizeLabel,
        data.imageCount,
        data.unitPrice,
        data.totalAmount,
        data.halfPaymentAmount,
        data.orderItemsJson ?? null,
      ]
    );
    return mapRow(result.rows[0]);
  }

  async findByOrderCode(orderCode) {
    const res = await this.pool.query(
      "SELECT * FROM concert_orders WHERE UPPER(order_code) = UPPER($1) AND deleted_at IS NULL LIMIT 1",
      [orderCode]
    );
    return res.rows[0]
      ? { ...mapRow(res.rows[0]), whatsappNormalized: res.rows[0].whatsapp_normalized }
      : null;
  }

  async findById(id) {
    const res = await this.pool.query(
      "SELECT * FROM concert_orders WHERE id = $1 LIMIT 1",
      [id]
    );
    return mapRow(res.rows[0]);
  }

  async attachReceipt(id, { filename, originalName, mimeType, previousFilename, pendingOnly }) {
    const res = await this.pool.query(
      `
      UPDATE concert_orders
      SET receipt_filename = $2,
          receipt_original_name = $3,
          receipt_mime_type = $4,
          receipt_uploaded_at = NOW(),
          status = CASE WHEN status = 'PENDING' THEN 'SLIP_UPLOADED' ELSE status END,
          updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
        AND receipt_filename IS NOT DISTINCT FROM $5
        AND (NOT $6 OR status = 'PENDING')
      RETURNING *
      `,
      [id, filename, originalName, mimeType, previousFilename, pendingOnly]
    );
    return mapRow(res.rows[0]);
  }

  async listOrders({
    search = "",
    status = "",
    studentClass = "",
    deleted = false,
    photoConfirmed = false,
    photoEdited = false,
  } = {}) {
    const conditions = [deleted ? "deleted_at IS NOT NULL" : "deleted_at IS NULL"];
    const params = [];

    if (!deleted && photoConfirmed) {
      conditions.push("photo_confirmed = TRUE");
    }

    if (!deleted && photoEdited) {
      conditions.push("photo_edited = TRUE");
    }

    if (status && status !== "ALL") {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (studentClass && studentClass !== "ALL") {
      params.push(studentClass);
      conditions.push(`LOWER(student_class) = LOWER($${params.length})`);
    }

    if (search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(order_code) LIKE $${idx} OR LOWER(full_name) LIKE $${idx} OR LOWER(parent_name) LIKE $${idx} OR LOWER(whatsapp_number) LIKE $${idx} OR LOWER(student_class) LIKE $${idx} OR LOWER(address) LIKE $${idx} OR LOWER(COALESCE(order_items_json, '')) LIKE $${idx})`
      );
    }

    const sort = deleted ? "deleted_at DESC, id DESC" : "created_at DESC, id DESC";
    const res = await this.pool.query(
      `SELECT * FROM concert_orders WHERE ${conditions.join(" AND ")} ORDER BY ${sort}`,
      params
    );
    return res.rows.map(mapRow);
  }

  async getStats() {
    const [res, classesRes, deletedRes] = await Promise.all([
      this.pool.query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_count,
        COUNT(*) FILTER (WHERE status = 'SLIP_UPLOADED')::int AS slip_uploaded_count,
        COUNT(*) FILTER (WHERE status IN ('HALF_PAID', 'FULL_PAID', 'DELIVERED'))::int AS confirmed_count,
        COUNT(*) FILTER (WHERE status = 'HALF_PAID')::int AS half_paid_count,
        COUNT(*) FILTER (WHERE status IN ('FULL_PAID', 'DELIVERED'))::int AS full_paid_count,
        COUNT(*) FILTER (WHERE status = 'DELIVERED')::int AS delivered_count,
        COUNT(*) FILTER (WHERE photo_confirmed = TRUE)::int AS photo_confirmed_count,
        COUNT(*) FILTER (WHERE photo_edited = TRUE)::int AS photo_edited_count,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN total_amount ELSE 0 END), 0)::bigint AS total_revenue,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN half_payment_amount ELSE 0 END), 0)::bigint AS expected_advance,
        COALESCE(SUM(
          CASE
            WHEN status = 'HALF_PAID' THEN half_payment_amount
            WHEN status IN ('FULL_PAID', 'DELIVERED') THEN total_amount
            ELSE 0
          END
        ), 0)::bigint AS received_amount,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN image_count ELSE 0 END), 0)::int AS total_frames
      FROM concert_orders
      WHERE deleted_at IS NULL
    `),
      this.pool.query(
        "SELECT DISTINCT student_class FROM concert_orders WHERE deleted_at IS NULL ORDER BY student_class ASC"
      ),
      this.pool.query("SELECT COUNT(*) AS total FROM concert_orders WHERE deleted_at IS NOT NULL"),
    ]);
    const row = res.rows[0];
    const totalRevenue = Number(row.total_revenue || 0);
    const receivedAmount = Number(row.received_amount || 0);
    return {
      totalOrders: Number(row.total_orders || 0),
      deletedCount: Number(deletedRes.rows[0].total),
      pendingCount: Number(row.pending_count || 0),
      slipUploadedCount: Number(row.slip_uploaded_count || 0),
      confirmedCount: Number(row.confirmed_count || 0),
      halfPaidCount: Number(row.half_paid_count || 0),
      fullPaidCount: Number(row.full_paid_count || 0),
      deliveredCount: Number(row.delivered_count || 0),
      photoConfirmedCount: Number(row.photo_confirmed_count || 0),
      photoEditedCount: Number(row.photo_edited_count || 0),
      totalRevenue,
      expectedAdvance: Number(row.expected_advance || 0),
      receivedAmount,
      balanceDue: Math.max(0, totalRevenue - receivedAmount),
      totalFrames: Number(row.total_frames || 0),
      classes: classesRes.rows.map((r) => r.student_class).filter(Boolean),
    };
  }

  async updateOrderStatus(
    id,
    { status, adminNotes, photoConfirmed, photoEdited, orderItemsJson }
  ) {
    const res = await this.pool.query(
      `
      UPDATE concert_orders
      SET status = COALESCE($2, status),
          admin_notes = COALESCE($3, admin_notes),
          photo_confirmed = COALESCE($4, photo_confirmed),
          photo_edited = COALESCE($5, photo_edited),
          order_items_json = COALESCE($6, order_items_json),
          updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
      RETURNING *
      `,
      [
        id,
        status ?? null,
        adminNotes ?? null,
        typeof photoConfirmed === "boolean" ? photoConfirmed : null,
        typeof photoEdited === "boolean" ? photoEdited : null,
        orderItemsJson ?? null,
      ]
    );
    return mapRow(res.rows[0]);
  }

  async setOrderDeleted(id, deleted) {
    const res = await this.pool.query(
      `UPDATE concert_orders
       SET deleted_at = ${deleted ? "NOW()" : "NULL"}, updated_at = NOW()
       WHERE id = $1 AND ${deleted ? "deleted_at IS NULL" : "deleted_at IS NOT NULL"}
       RETURNING *`,
      [id]
    );
    return res.rows[0] ? mapRow(res.rows[0]) : this.findById(id);
  }

  async ping() {
    await this.pool.query("SELECT 1");
  }

  async close() {
    await this.pool.end();
  }
}

class SqliteStore {
  constructor(dbPath) {
    this.engine = HAS_CUSTOM_SQLITE_PATH ? "sqlite" : "sqlite-dev";
    this.dbPath = dbPath;
    this.db = null;
  }

  async init() {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const { DatabaseSync } = await import("node:sqlite");
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS concert_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_code TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        parent_name TEXT NOT NULL,
        whatsapp_number TEXT NOT NULL,
        whatsapp_normalized TEXT NOT NULL,
        address TEXT NOT NULL,
        student_class TEXT NOT NULL,
        frame_size_id TEXT NOT NULL,
        frame_size_label TEXT NOT NULL,
        image_count INTEGER NOT NULL,
        unit_price INTEGER NOT NULL,
        total_amount INTEGER NOT NULL,
        half_payment_amount INTEGER NOT NULL,
        order_items_json TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        photo_confirmed INTEGER NOT NULL DEFAULT 0,
        photo_edited INTEGER NOT NULL DEFAULT 0,
        receipt_filename TEXT,
        receipt_original_name TEXT,
        receipt_mime_type TEXT,
        receipt_uploaded_at TEXT,
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_concert_orders_status ON concert_orders (status);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_class ON concert_orders (student_class);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_created_at ON concert_orders (created_at DESC);
    `);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const columns = this.db.prepare("PRAGMA table_info(concert_orders)").all();
      const colNames = new Set(columns.map((column) => column.name));
      if (!colNames.has("deleted_at")) {
        this.db.exec("ALTER TABLE concert_orders ADD COLUMN deleted_at TEXT");
      }
      if (!colNames.has("order_items_json")) {
        this.db.exec("ALTER TABLE concert_orders ADD COLUMN order_items_json TEXT");
      }
      if (!colNames.has("photo_confirmed")) {
        this.db.exec(
          "ALTER TABLE concert_orders ADD COLUMN photo_confirmed INTEGER NOT NULL DEFAULT 0"
        );
      }
      if (!colNames.has("photo_edited")) {
        this.db.exec(
          "ALTER TABLE concert_orders ADD COLUMN photo_edited INTEGER NOT NULL DEFAULT 0"
        );
      }
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_concert_orders_deleted_at ON concert_orders (deleted_at)
          WHERE deleted_at IS NOT NULL;
        COMMIT;
      `);
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  async createOrder(data) {
    const now = new Date().toISOString();
    const row = this.db
      .prepare(`
        WITH next_order AS (
          SELECT MAX(
            COALESCE((SELECT seq FROM sqlite_sequence WHERE name = 'concert_orders'), 0),
            COALESCE((SELECT MAX(id) FROM concert_orders), 0)
          ) + 1 AS id
        )
        INSERT INTO concert_orders (
          id, order_code, full_name, parent_name, whatsapp_number, whatsapp_normalized,
          address, student_class, frame_size_id, frame_size_label,
          image_count, unit_price, total_amount, half_payment_amount, order_items_json, status,
          admin_notes, created_at, updated_at
        )
        SELECT id, printf('%s-%03d', @prefix, id),
          @fullName, @parentName, @whatsappNumber, @whatsappNormalized,
          @address, @studentClass, @frameSizeId, @frameSizeLabel,
          @imageCount, @unitPrice, @totalAmount, @halfPaymentAmount, @orderItemsJson,
          'PENDING', '', @now, @now
        FROM next_order
        RETURNING *
      `)
      .get({
        prefix: ORDER_PREFIX,
        fullName: data.fullName,
        parentName: data.parentName,
        whatsappNumber: data.whatsappNumber,
        whatsappNormalized: data.whatsappNormalized,
        address: data.address,
        studentClass: data.studentClass,
        frameSizeId: data.frameSizeId,
        frameSizeLabel: data.frameSizeLabel,
        imageCount: data.imageCount,
        unitPrice: data.unitPrice,
        totalAmount: data.totalAmount,
        halfPaymentAmount: data.halfPaymentAmount,
        orderItemsJson: data.orderItemsJson ?? null,
        now,
      });
    return mapRow(row);
  }

  async findByOrderCode(orderCode) {
    const row = this.db
      .prepare("SELECT * FROM concert_orders WHERE UPPER(order_code) = UPPER(?) AND deleted_at IS NULL LIMIT 1")
      .get(orderCode);
    return row ? { ...mapRow(row), whatsappNormalized: row.whatsapp_normalized } : null;
  }

  async findById(id) {
    const row = this.db
      .prepare("SELECT * FROM concert_orders WHERE id = ? LIMIT 1")
      .get(id);
    return mapRow(row);
  }

  async attachReceipt(id, { filename, originalName, mimeType, previousFilename, pendingOnly }) {
    const now = new Date().toISOString();
    const row = this.db
      .prepare(
        `
        UPDATE concert_orders
        SET receipt_filename = ?,
            receipt_original_name = ?,
            receipt_mime_type = ?,
            receipt_uploaded_at = ?,
            status = CASE WHEN status = 'PENDING' THEN 'SLIP_UPLOADED' ELSE status END,
            updated_at = ?
        WHERE id = ?
          AND deleted_at IS NULL
          AND receipt_filename IS ?
          AND (? = 0 OR status = 'PENDING')
        RETURNING *
        `
      )
      .get(filename, originalName, mimeType, now, now, id, previousFilename, Number(pendingOnly));
    return mapRow(row);
  }

  async listOrders({
    search = "",
    status = "",
    studentClass = "",
    deleted = false,
    photoConfirmed = false,
    photoEdited = false,
  } = {}) {
    const conditions = [deleted ? "deleted_at IS NOT NULL" : "deleted_at IS NULL"];
    const params = [];

    if (!deleted && photoConfirmed) {
      conditions.push("photo_confirmed = 1");
    }

    if (!deleted && photoEdited) {
      conditions.push("photo_edited = 1");
    }

    if (status && status !== "ALL") {
      conditions.push("status = ?");
      params.push(status);
    }

    if (studentClass && studentClass !== "ALL") {
      conditions.push("LOWER(student_class) = LOWER(?)");
      params.push(studentClass);
    }

    if (search.trim()) {
      const pattern = `%${search.trim().toLowerCase()}%`;
      conditions.push(
        "(LOWER(order_code) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(parent_name) LIKE ? OR LOWER(whatsapp_number) LIKE ? OR LOWER(student_class) LIKE ? OR LOWER(address) LIKE ? OR LOWER(COALESCE(order_items_json, '')) LIKE ?)"
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const sort = deleted ? "deleted_at DESC, id DESC" : "created_at DESC, id DESC";
    const rows = this.db
      .prepare(`SELECT * FROM concert_orders WHERE ${conditions.join(" AND ")} ORDER BY ${sort}`)
      .all(...params);
    return rows.map(mapRow);
  }

  async getStats() {
    const row = this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_orders,
          SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_count,
          SUM(CASE WHEN status = 'SLIP_UPLOADED' THEN 1 ELSE 0 END) AS slip_uploaded_count,
          SUM(CASE WHEN status IN ('HALF_PAID', 'FULL_PAID', 'DELIVERED') THEN 1 ELSE 0 END) AS confirmed_count,
          SUM(CASE WHEN status = 'HALF_PAID' THEN 1 ELSE 0 END) AS half_paid_count,
          SUM(CASE WHEN status IN ('FULL_PAID', 'DELIVERED') THEN 1 ELSE 0 END) AS full_paid_count,
          SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_count,
          SUM(CASE WHEN photo_confirmed = 1 THEN 1 ELSE 0 END) AS photo_confirmed_count,
          SUM(CASE WHEN photo_edited = 1 THEN 1 ELSE 0 END) AS photo_edited_count,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN total_amount ELSE 0 END), 0) AS total_revenue,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN half_payment_amount ELSE 0 END), 0) AS expected_advance,
          COALESCE(SUM(
            CASE
              WHEN status = 'HALF_PAID' THEN half_payment_amount
              WHEN status IN ('FULL_PAID', 'DELIVERED') THEN total_amount
              ELSE 0
            END
          ), 0) AS received_amount,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN image_count ELSE 0 END), 0) AS total_frames
        FROM concert_orders
        WHERE deleted_at IS NULL
        `
      )
      .get();

    const classes = this.db
      .prepare("SELECT DISTINCT student_class FROM concert_orders WHERE deleted_at IS NULL ORDER BY student_class ASC")
      .all()
      .map((r) => r.student_class)
      .filter(Boolean);

    const totalRevenue = Number(row.total_revenue || 0);
    const receivedAmount = Number(row.received_amount || 0);

    return {
      totalOrders: Number(row.total_orders || 0),
      deletedCount: Number(
        this.db
          .prepare("SELECT COUNT(*) AS total FROM concert_orders WHERE deleted_at IS NOT NULL")
          .get()?.total || 0
      ),
      pendingCount: Number(row.pending_count || 0),
      slipUploadedCount: Number(row.slip_uploaded_count || 0),
      confirmedCount: Number(row.confirmed_count || 0),
      halfPaidCount: Number(row.half_paid_count || 0),
      fullPaidCount: Number(row.full_paid_count || 0),
      deliveredCount: Number(row.delivered_count || 0),
      photoConfirmedCount: Number(row.photo_confirmed_count || 0),
      photoEditedCount: Number(row.photo_edited_count || 0),
      totalRevenue,
      expectedAdvance: Number(row.expected_advance || 0),
      receivedAmount,
      balanceDue: Math.max(0, totalRevenue - receivedAmount),
      totalFrames: Number(row.total_frames || 0),
      classes,
    };
  }

  async updateOrderStatus(
    id,
    { status, adminNotes, photoConfirmed, photoEdited, orderItemsJson }
  ) {
    const now = new Date().toISOString();
    const row = this.db
      .prepare(
        `
        UPDATE concert_orders
        SET status = COALESCE(?, status),
            admin_notes = COALESCE(?, admin_notes),
            photo_confirmed = COALESCE(?, photo_confirmed),
            photo_edited = COALESCE(?, photo_edited),
            order_items_json = COALESCE(?, order_items_json),
            updated_at = ?
        WHERE id = ?
          AND deleted_at IS NULL
        RETURNING *
        `
      )
      .get(
        status ?? null,
        adminNotes ?? null,
        typeof photoConfirmed === "boolean" ? Number(photoConfirmed) : null,
        typeof photoEdited === "boolean" ? Number(photoEdited) : null,
        orderItemsJson ?? null,
        now,
        id
      );
    return mapRow(row);
  }

  async setOrderDeleted(id, deleted) {
    const now = new Date().toISOString();
    const row = this.db.prepare(
      `UPDATE concert_orders
       SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND ${deleted ? "deleted_at IS NULL" : "deleted_at IS NOT NULL"}
       RETURNING *`
    ).get(deleted ? now : null, now, id);
    return row ? mapRow(row) : this.findById(id);
  }

  async ping() {
    this.db.prepare("SELECT 1").get();
  }

  async close() {
    this.db?.close();
  }
}

export async function createOrderStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const store = DATABASE_URL
    ? new PostgresStore(DATABASE_URL)
    : new SqliteStore(SQLITE_PATH);
  await store.init();
  return store;
}

export { buildPublicOrder, buildReceiptOrder };
