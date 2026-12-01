// Tiny fetch wrapper for the SkillForge REST API (session auth + CSRF).
function cookie(name) {
  return document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1];
}

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.detail || "Request failed");
    this.status = status;
    this.data = data;
  }
}

async function request(method, path, body) {
  const headers = {};
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (method !== "GET") headers["X-CSRFToken"] = cookie("csrftoken") || "";
  const res = await fetch("/api" + path, { method, headers, body: payload, credentials: "same-origin" });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const api = {
  get: (p) => request("GET", p),
  post: (p, b) => request("POST", p, b ?? {}),
  put: (p, b) => request("PUT", p, b),
  patch: (p, b) => request("PATCH", p, b),
  del: (p) => request("DELETE", p),
  csrf: () => request("GET", "/auth/csrf/"),
};

// First error message out of a DRF validation response.
export function firstError(err) {
  const d = err?.data;
  if (!d) return err?.message || "Something went wrong.";
  if (d.detail) return d.detail;
  const [k, v] = Object.entries(d)[0] || [];
  return k ? `${k}: ${Array.isArray(v) ? v[0] : v}` : "Something went wrong.";
}
