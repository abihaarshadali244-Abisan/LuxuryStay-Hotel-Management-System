// ========================================
// LUXURYSTAY CLIENT — API CLIENT
// ========================================

const BASE = "/api";

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEY = "luxurystay_token";

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable — session stays in memory only */
  }
};

/**
 * Thin fetch wrapper against the LuxuryStay Express API.
 * Sends the JWT as a bearer header and includes cookies for the cookie flow.
 */
export async function api(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  const authToken = token ?? getToken();
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      credentials: "include",
      signal,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError(
      "Backend se connect nahi ho paya. Kya Express server chal raha hai?",
      0,
    );
  }

  const type = res.headers.get("content-type") || "";
  const payload = type.includes("application/json")
    ? await res.json().catch(() => ({}))
    : await res.text().catch(() => "");

  if (!res.ok) {
    const message =
      (payload && payload.message) ||
      (res.status === 502
        ? "Backend server ya database reachable nahi hai. Express aur MongoDB chalayein."
        : null) ||
      (res.status === 401
        ? "Session expire ho gaya. Dobara login karein."
        : res.status === 403
          ? "Is section ka access aap ke role ke paas nahi hai."
          : `Request failed (${res.status}).`);
    throw new ApiError(message, res.status, payload);
  }

  return payload;
}

/** Returns the first array found under any of the given keys (defensive against API shape). */
export function pickList(payload, keys) {
  const root = payload?.data ?? payload ?? {};
  for (const key of keys) {
    if (Array.isArray(root?.[key])) return root[key];
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return [];
}

/** Returns the first object found under any of the given keys. */
export function pickObject(payload, keys) {
  for (const key of keys) {
    const value = payload?.[key];
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  }
  return {};
}

export const pickUser = (payload) =>
  payload?.data?.user || payload?.user || null;

export const formatMoney = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "LS";
