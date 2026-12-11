import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ORDERS_API_ROOT = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(ORDERS_API_ROOT, ".env") });

export const HOST = process.env.HOST || "127.0.0.1";
export const PORT = Number.parseInt(process.env.PORT || "4100", 10);
export const DATABASE_URL = (process.env.DATABASE_URL || "").trim();
export const ORDER_PREFIX = (process.env.ORDER_PREFIX || "RS")
  .trim()
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, "") || "RS";

export const DATA_DIR = path.join(ORDERS_API_ROOT, "data");
export const HAS_CUSTOM_SQLITE_PATH = Boolean(process.env.SQLITE_PATH?.trim());
export const SQLITE_PATH = HAS_CUSTOM_SQLITE_PATH
  ? path.resolve(process.env.SQLITE_PATH.trim())
  : path.join(DATA_DIR, "dev-orders.sqlite");
export const RECEIPTS_DIR = process.env.RECEIPTS_DIR?.trim()
  ? path.resolve(process.env.RECEIPTS_DIR.trim())
  : path.join(DATA_DIR, "receipts");

export const ADMIN_PASSWORD =
  (process.env.ADMIN_PASSWORD || "").trim() || "nuranova-admin-2026";
export const ADMIN_SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || "").trim() ||
  "dev-only-orders-session-secret-change-me-in-production-9f8e7d6c5b";
export const ADMIN_COOKIE_NAME = "nuranova_orders_admin";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";

export const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173,https://nuranova.lk,https://www.nuranova.lk"
)
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

export const MAX_RECEIPT_BYTES = 8 * 1024 * 1024; // 8 MB

export const FRAME_SIZES = Object.freeze([
  { id: "6x8", label: "6 × 8 inches", price: 1500 },
  { id: "8x12", label: "8 × 12 inches", price: 2000 },
  { id: "10x12", label: "10 × 12 inches", price: 2500 },
  { id: "10x15", label: "10 × 15 inches", price: 3000 },
  { id: "12x15", label: "12 × 15 inches", price: 4000 },
  { id: "12x18", label: "12 × 18 inches", price: 6000 },
]);

export const FRAME_SIZE_MAP = new Map(FRAME_SIZES.map((item) => [item.id, item]));

export const VALID_STATUSES = new Set([
  "PENDING",
  "SLIP_UPLOADED",
  "HALF_PAID",
  "FULL_PAID",
  "DELIVERED",
  "CANCELLED",
]);

export function normalizePhoneDigits(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length >= 9) {
    return digits.slice(-9);
  }
  return digits;
}

export function formatOrderCode(numericId) {
  return `${ORDER_PREFIX}-${String(numericId).padStart(4, "0")}`;
}
