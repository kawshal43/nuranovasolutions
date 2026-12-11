import crypto from "node:crypto";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_PASSWORD,
  ADMIN_SESSION_SECRET,
  ADMIN_SESSION_TTL_SECONDS,
  COOKIE_SECURE,
} from "./config.js";

const loginAttempts = new Map();
const MAX_ATTEMPTS = 15;
const WINDOW_MS = 15 * 60 * 1000;

function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest();
}

export function verifyAdminPassword(candidate) {
  if (!candidate || typeof candidate !== "string") {
    return false;
  }
  return crypto.timingSafeEqual(sha256(candidate), sha256(ADMIN_PASSWORD));
}

export function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function resetLoginRateLimit(ip) {
  loginAttempts.delete(ip);
}

function signPayload(payloadB64) {
  return crypto
    .createHmac("sha256", ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
}

export function createAdminSessionToken() {
  const payload = {
    sub: "concert-orders-admin",
    type: "orders-admin-session",
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, signature] = parts;
  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    return (
      parsed.type === "orders-admin-session" &&
      parsed.sub === "concert-orders-admin" &&
      typeof parsed.exp === "number" &&
      parsed.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export function parseCookie(headerValue, name) {
  if (!headerValue || typeof headerValue !== "string") return null;
  for (const part of headerValue.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

export function buildAdminCookie(token) {
  const attrs = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/api/orders",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${ADMIN_SESSION_TTL_SECONDS}`,
  ];
  if (COOKIE_SECURE) {
    attrs.push("Secure");
  }
  return attrs.join("; ");
}

export function buildClearAdminCookie() {
  const attrs = [
    `${ADMIN_COOKIE_NAME}=`,
    "Path=/api/orders",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (COOKIE_SECURE) {
    attrs.push("Secure");
  }
  return attrs.join("; ");
}

export function isAdminRequest(req) {
  const cookieToken = parseCookie(req.headers.cookie, ADMIN_COOKIE_NAME);
  return verifyAdminSessionToken(cookieToken);
}

export function requireAdmin(req, res, next) {
  if (!isAdminRequest(req)) {
    res.status(401).json({ message: "Admin authentication required." });
    return;
  }
  next();
}
