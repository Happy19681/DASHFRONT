const configuredApiBase = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const API_ORIGIN = configuredApiBase
  ? configuredApiBase.replace(/\/api$/i, "")
  : import.meta.env.DEV
    ? "http://localhost:8000"
    : "https://dashboard-api-3mqv.onrender.com";
const API_BASE_URL = `${API_ORIGIN}/api`;
const AUTH_TOKEN_KEY = "dashboard-access-token";
const GET_CACHE_MS = 8000;
const responseCache = new Map();
const pendingRequests = new Map();

export function clearApiCache() {
  responseCache.clear();
  pendingRequests.clear();
}

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    throw new Error("Your browser could not save the sign-in session. Enable session storage and try again.");
  }
}

export function clearAuthToken() {
  try {
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // The API still rejects expired tokens if browser storage is unavailable.
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const method = (options.method ?? "GET").toUpperCase();
  const isRead = method === "GET";
  const cacheKey = `${token ?? "public"}:${path}`;

  if (isRead) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.payload;
    if (pendingRequests.has(cacheKey)) return pendingRequests.get(cacheKey);
  }

  const request = (async () => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (response.status === 401 && path !== "/auth/login") {
      window.dispatchEvent(new Event("dashboard:unauthorized"));
    }
    if (!response.ok) {
      throw new Error(payload?.detail ?? `API request failed (${response.status})`);
    }

    if (isRead) responseCache.set(cacheKey, { payload, expiresAt: Date.now() + GET_CACHE_MS });
    else clearApiCache();
    return payload;
  })();

  if (!isRead) return request;
  pendingRequests.set(cacheKey, request);
  try {
    return await request;
  } finally {
    pendingRequests.delete(cacheKey);
  }
}
