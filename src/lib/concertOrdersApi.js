const ORDERS_API_BASE = (import.meta.env.VITE_ORDERS_API_BASE_URL || "").replace(/\/$/, "");

async function parseApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => "");

  if (!response.ok) {
    const message =
      (payload && typeof payload === "object" && payload.message) ||
      (typeof payload === "string" && payload.trim()) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

async function requestJson(path, options = {}) {
  const { body, headers, ...rest } = options;
  const response = await fetch(`${ORDERS_API_BASE}${path}`, {
    credentials: "include",
    ...rest,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return parseApiResponse(response);
}

export function createConcertOrder(payload) {
  return requestJson("/api/orders", {
    method: "POST",
    body: payload,
  });
}

export function lookupConcertOrder(orderCode, whatsappNumber) {
  const safeCode = encodeURIComponent(String(orderCode || "").trim().toUpperCase());
  const trimmedPhone = String(whatsappNumber || "").trim();
  return requestJson(`/api/orders/${safeCode}/lookup`, {
    method: "POST",
    ...(trimmedPhone ? { body: { whatsappNumber: trimmedPhone } } : {}),
  });
}

export async function uploadConcertReceipt(orderCode, file, whatsappNumber) {
  const safeCode = encodeURIComponent(String(orderCode || "").trim().toUpperCase());
  const formData = new FormData();
  if (whatsappNumber) formData.append("whatsappNumber", whatsappNumber);
  formData.append("receipt", file);

  const response = await fetch(`${ORDERS_API_BASE}/api/orders/${safeCode}/receipt`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  return parseApiResponse(response);
}

export function getOrdersAdminSession() {
  return requestJson("/api/orders/admin/session", { method: "GET" });
}

export function loginOrdersAdmin(password) {
  return requestJson("/api/orders/admin/login", {
    method: "POST",
    body: { password },
  });
}

export function logoutOrdersAdmin() {
  return requestJson("/api/orders/admin/logout", { method: "POST" });
}

function buildFilterQuery(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "ALL") params.set("status", filters.status);
  if (filters.studentClass && filters.studentClass !== "ALL") {
    params.set("studentClass", filters.studentClass);
  }
  if (filters.photoConfirmed) params.set("photoConfirmed", "1");
  if (filters.photoEdited) params.set("photoEdited", "1");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function listAdminOrders(filters = {}) {
  const query = buildFilterQuery(filters);
  const deleted = filters.deleted ? `${query ? "&" : "?"}deleted=1` : "";
  return requestJson(`/api/orders/admin/list${query}${deleted}`, {
    method: "GET",
    signal: filters.signal,
  });
}

export function updateAdminOrder(id, body) {
  return requestJson(`/api/orders/admin/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body,
  });
}

export function setAdminOrderDeleted(id, deleted) {
  return requestJson(`/api/orders/admin/${encodeURIComponent(id)}/deletion`, {
    method: "PATCH",
    body: { deleted },
  });
}

export function getAdminReceiptUrl(id) {
  return `${ORDERS_API_BASE}/api/orders/admin/${encodeURIComponent(id)}/receipt`;
}

export function getAdminExportCsvUrl(filters = {}) {
  return `${ORDERS_API_BASE}/api/orders/admin/export.csv${buildFilterQuery(filters)}`;
}
