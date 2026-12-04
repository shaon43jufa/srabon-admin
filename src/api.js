// The only place that talks to srabon-api. Session cookie + CSRF token (from JSON).
const BASE = import.meta.env.VITE_API_URL.replace(/\/$/, "");
let csrfToken = null;

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.detail || (status ? `Error ${status}` : "Can't reach the API. Is it running?"));
    this.status = status;
    this.data = data || {};
  }
  // field errors from DRF: { email: ["…"] }
  field(name) {
    const v = this.data[name];
    return Array.isArray(v) ? v.join(" ") : v || "";
  }
}

export function setCsrf(token) {
  csrfToken = token || null;
}

async function csrf() {
  if (!csrfToken) {
    const r = await fetch(`${BASE}/v1/accounts/csrf/`, { credentials: "include" });
    csrfToken = (await r.json()).csrfToken;
  }
  return csrfToken;
}

export async function api(path, { method = "GET", body, query } = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  }
  const headers = { Accept: "application/json" };
  const isForm = body instanceof FormData; // file uploads go as multipart
  if (method !== "GET") {
    if (!isForm) headers["Content-Type"] = "application/json";
    headers["X-CSRFToken"] = await csrf();
  }
  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, null);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403 && /csrf/i.test(data.detail || "")) csrfToken = null;
    throw new ApiError(response.status, data);
  }
  return data;
}
