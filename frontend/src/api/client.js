/**
 * Talks to the PlayAxis API.
 *
 * `request` sends one call and turns failures into readable errors. `cached`
 * shares identical reads that are in flight and keeps their answer for a short
 * time. Writes sent through `request` drop the cached reads they affect.
 */
const configured = (process.env.REACT_APP_API_URL || "").replace(/\/+$/, "");
const API_URL = configured.endsWith("/api/v1")
  ? configured
  : `${configured}/api/v1`;

const REQUEST_TIMEOUT = 35000;
const PLACES_TIMEOUT = 45000;
const MAX_CACHE_ENTRIES = 200;

const cache = new Map();
const pending = new Map();

// The reads that change when something is written below each API path.
const READS_AFFECTED_BY = {
  workouts: ["/workouts", "/goals", "/recommendations"],
  users: ["/users", "/auth/me", "/recommendations"],
  goals: ["/goals", "/recommendations"],
  community: ["/community"],
  clubs: ["/clubs", "/sessions", "/events/local-", "/recommendations"],
  sessions: ["/sessions", "/clubs", "/events/local-", "/recommendations"],
};

function invalidateAfterWrite(path) {
  const [, resource] = path.split("?")[0].split("/");
  const prefixes = READS_AFFECTED_BY[resource];
  if (!prefixes) return;
  const isAffected = (entry) =>
    prefixes.some((prefix) => entry.path.startsWith(prefix));
  for (const entries of [cache, pending])
    for (const [key, entry] of entries)
      if (isAffected(entry)) entries.delete(key);
}

function errorMessage(data) {
  const detail = data?.detail;
  if (Array.isArray(detail))
    return detail
      .map(({ loc, msg }) => `${loc?.slice(1).join(" ") || "Value"}: ${msg}`)
      .join(". ");
  return detail || "The request could not be completed. Please try again.";
}

function expireSession(token) {
  // A late reply to a previous account must not sign out the current one.
  if (token !== localStorage.getItem("token")) return;
  localStorage.removeItem("token");
  window.dispatchEvent(new Event("session-expired"));
}

async function readResponse(response, path, token) {
  const data =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/login"))
      expireSession(token);
    const error = new Error(errorMessage(data));
    error.status = response.status;
    throw error;
  }
  if (data === null && response.status !== 204)
    throw new Error(
      "The server returned an unreadable response. Please try again.",
    );
  return data;
}

export async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (options.signal?.aborted) abort();
  else options.signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(
    abort,
    path.startsWith("/places") ? PLACES_TIMEOUT : REQUEST_TIMEOUT,
  );
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options.body && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
    const data = await readResponse(response, path, token);
    if (options.method && options.method !== "GET") invalidateAfterWrite(path);
    return data;
  } catch (error) {
    if (error.name === "AbortError" && !options.signal?.aborted)
      throw new Error(
        "The provider is taking too long. Please try again in a moment.",
      );
    if (error instanceof TypeError)
      throw new Error(
        "Unable to connect. Check your connection and try again.",
      );
    throw error;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
  }
}

const send = (method) => (path, body) =>
  request(path, { method, ...(body && { body: JSON.stringify(body) }) });

export const post = send("POST");
export const put = send("PUT");
export const remove = send("DELETE");

function store(key, path, data, ttl) {
  const now = Date.now();
  for (const [storedKey, stored] of cache)
    if (stored.expires <= now) cache.delete(storedKey);
  cache.set(key, { path, data, expires: now + ttl });
  while (cache.size > MAX_CACHE_ENTRIES)
    cache.delete(cache.keys().next().value);
}

export function cached(path, ttl = 60000) {
  const key = `${localStorage.getItem("token") || "public"}:${path}`;
  const hit = cache.get(key);
  if (hit && Date.now() < hit.expires) return Promise.resolve(hit.data);
  cache.delete(key);
  if (pending.has(key)) return pending.get(key).promise;

  const entry = { path };
  entry.promise = request(path)
    .then((data) => {
      // Invalidated requests may finish, but must never repopulate the cache.
      if (pending.get(key) === entry) store(key, path, data, ttl);
      return data;
    })
    .finally(() => {
      if (pending.get(key) === entry) pending.delete(key);
    });
  pending.set(key, entry);
  return entry.promise;
}

export function clearCache() {
  cache.clear();
  pending.clear();
}
