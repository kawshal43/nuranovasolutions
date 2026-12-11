import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import {
  DATA_DIR,
  DATABASE_URL,
  HAS_CUSTOM_SQLITE_PATH,
  SQLITE_PATH,
  formatOrderCode,
} from "./config.js";

function mapRow(row) {
  if (!row) return null;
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
    totalAmount: Number(row.total_amount),
    halfPaymentAmount: Number(row.half_payment_amount),
    status: row.status,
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
    status: order.status,
    hasReceipt: order.hasReceipt,
    receiptOriginalName: order.receiptOriginalName,
    receiptUploadedAt: order.receiptUploadedAt,
    createdAt: order.createdAt,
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
        frame_size_label VARCHAR(40) NOT NULL,
        image_count INTEGER NOT NULL,
        unit_price INTEGER NOT NULL,
        total_amount INTEGER NOT NULL,
        half_payment_amount INTEGER NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
        receipt_filename VARCHAR(255),
        receipt_original_name VARCHAR(255),
        receipt_mime_type VARCHAR(100),
        receipt_uploaded_at TIMESTAMPTZ,
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_concert_orders_status ON concert_orders (status);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_class ON concert_orders (student_class);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_created_at ON concert_orders (created_at DESC);
    `);
  }

  async createOrder(data) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const idRes = await client.query(
        "SELECT nextval(pg_get_serial_sequence('concert_orders', 'id')) AS next_id"
      );
      const nextId = Number(idRes.rows[0].next_id);
      const orderCode = formatOrderCode(nextId);

      const insertRes = await client.query(
        `
        INSERT INTO concert_orders (
          id, order_code, full_name, parent_name, whatsapp_number, whatsapp_normalized,
          address, student_class, frame_size_id, frame_size_label,
          image_count, unit_price, total_amount, half_payment_amount, status
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'PENDING')
        RETURNING *
        `,
        [
          nextId,
          orderCode,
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
        ]
      );
      await client.query("COMMIT");
      return mapRow(insertRes.rows[0]);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async findByOrderCode(orderCode) {
    const res = await this.pool.query(
      "SELECT * FROM concert_orders WHERE UPPER(order_code) = UPPER($1) LIMIT 1",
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

  async attachReceipt(id, { filename, originalName, mimeType }) {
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
      RETURNING *
      `,
      [id, filename, originalName, mimeType]
    );
    return mapRow(res.rows[0]);
  }

  async listOrders({ search = "", status = "", studentClass = "" } = {}) {
    const conditions = [];
    const params = [];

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
        `(LOWER(order_code) LIKE $${idx} OR LOWER(full_name) LIKE $${idx} OR LOWER(parent_name) LIKE $${idx} OR LOWER(whatsapp_number) LIKE $${idx} OR LOWER(student_class) LIKE $${idx} OR LOWER(address) LIKE $${idx})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const res = await this.pool.query(
      `SELECT * FROM concert_orders ${whereClause} ORDER BY created_at DESC, id DESC`,
      params
    );
    return res.rows.map(mapRow);
  }

  async getStats() {
    const res = await this.pool.query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_count,
        COUNT(*) FILTER (WHERE status = 'SLIP_UPLOADED')::int AS slip_uploaded_count,
        COUNT(*) FILTER (WHERE status IN ('HALF_PAID', 'FULL_PAID', 'DELIVERED'))::int AS confirmed_count,
        COUNT(*) FILTER (WHERE status = 'DELIVERED')::int AS delivered_count,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN total_amount ELSE 0 END), 0)::bigint AS total_revenue,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN half_payment_amount ELSE 0 END), 0)::bigint AS expected_advance,
        COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN image_count ELSE 0 END), 0)::int AS total_frames
      FROM concert_orders
    `);
    const row = res.rows[0];
    const classesRes = await this.pool.query(
      "SELECT DISTINCT student_class FROM concert_orders ORDER BY student_class ASC"
    );
    return {
      totalOrders: Number(row.total_orders || 0),
      pendingCount: Number(row.pending_count || 0),
      slipUploadedCount: Number(row.slip_uploaded_count || 0),
      confirmedCount: Number(row.confirmed_count || 0),
      deliveredCount: Number(row.delivered_count || 0),
      totalRevenue: Number(row.total_revenue || 0),
      expectedAdvance: Number(row.expected_advance || 0),
      totalFrames: Number(row.total_frames || 0),
      classes: classesRes.rows.map((r) => r.student_class).filter(Boolean),
    };
  }

  async updateOrderStatus(id, { status, adminNotes }) {
    const res = await this.pool.query(
      `
      UPDATE concert_orders
      SET status = COALESCE($2, status),
          admin_notes = COALESCE($3, admin_notes),
          updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id, status ?? null, adminNotes ?? null]
    );
    return mapRow(res.rows[0]);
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
        status TEXT NOT NULL DEFAULT 'PENDING',
        receipt_filename TEXT,
        receipt_original_name TEXT,
        receipt_mime_type TEXT,
        receipt_uploaded_at TEXT,
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_concert_orders_status ON concert_orders (status);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_class ON concert_orders (student_class);
      CREATE INDEX IF NOT EXISTS idx_concert_orders_created_at ON concert_orders (created_at DESC);
    `);
  }

  async createOrder(data) {
    const now = new Date().toISOString();
    const tempCode = `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    this.db.exec("BEGIN IMMEDIATE");
    try {
      const insertStmt = this.db.prepare(`
        INSERT INTO concert_orders (
          order_code, full_name, parent_name, whatsapp_number, whatsapp_normalized,
          address, student_class, frame_size_id, frame_size_label,
          image_count, unit_price, total_amount, half_payment_amount, status,
          admin_notes, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', '', ?, ?)
      `);
      const info = insertStmt.run(
        tempCode,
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
        now,
        now
      );
      const id = Number(info.lastInsertRowid);
      const orderCode = formatOrderCode(id);
      this.db
        .prepare("UPDATE concert_orders SET order_code = ? WHERE id = ?")
        .run(orderCode, id);
      const row = this.db
        .prepare("SELECT * FROM concert_orders WHERE id = ?")
        .get(id);
      this.db.exec("COMMIT");
      return mapRow(row);
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  async findByOrderCode(orderCode) {
    const row = this.db
      .prepare("SELECT * FROM concert_orders WHERE UPPER(order_code) = UPPER(?) LIMIT 1")
      .get(orderCode);
    return row ? { ...mapRow(row), whatsappNormalized: row.whatsapp_normalized } : null;
  }

  async findById(id) {
    const row = this.db
      .prepare("SELECT * FROM concert_orders WHERE id = ? LIMIT 1")
      .get(id);
    return mapRow(row);
  }

  async attachReceipt(id, { filename, originalName, mimeType }) {
    const now = new Date().toISOString();
    this.db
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
        `
      )
      .run(filename, originalName, mimeType, now, now, id);
    return this.findById(id);
  }

  async listOrders({ search = "", status = "", studentClass = "" } = {}) {
    const conditions = [];
    const params = [];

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
        "(LOWER(order_code) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(parent_name) LIKE ? OR LOWER(whatsapp_number) LIKE ? OR LOWER(student_class) LIKE ? OR LOWER(address) LIKE ?)"
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT * FROM concert_orders ${whereClause} ORDER BY created_at DESC, id DESC`)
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
          SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered_count,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN total_amount ELSE 0 END), 0) AS total_revenue,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN half_payment_amount ELSE 0 END), 0) AS expected_advance,
          COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN image_count ELSE 0 END), 0) AS total_frames
        FROM concert_orders
        `
      )
      .get();

    const classes = this.db
      .prepare("SELECT DISTINCT student_class FROM concert_orders ORDER BY student_class ASC")
      .all()
      .map((r) => r.student_class)
      .filter(Boolean);

    return {
      totalOrders: Number(row.total_orders || 0),
      pendingCount: Number(row.pending_count || 0),
      slipUploadedCount: Number(row.slip_uploaded_count || 0),
      confirmedCount: Number(row.confirmed_count || 0),
      deliveredCount: Number(row.delivered_count || 0),
      totalRevenue: Number(row.total_revenue || 0),
      expectedAdvance: Number(row.expected_advance || 0),
      totalFrames: Number(row.total_frames || 0),
      classes,
    };
  }

  async updateOrderStatus(id, { status, adminNotes }) {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `
        UPDATE concert_orders
        SET status = COALESCE(?, status),
            admin_notes = COALESCE(?, admin_notes),
            updated_at = ?
        WHERE id = ?
        `
      )
      .run(status ?? null, adminNotes ?? null, now, id);
    return this.findById(id);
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

export { buildPublicOrder };
