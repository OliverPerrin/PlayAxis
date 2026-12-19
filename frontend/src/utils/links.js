/** Provider links are untrusted: only web addresses are ever rendered. */
export function safeURL(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** A same-site path to return to after signing in, ignoring anything else. */
export function safeReturnPath(value) {
  try {
    const { origin, pathname, search, hash } = new URL(
      value || "/",
      window.location.origin,
    );
    if (origin === window.location.origin && !pathname.startsWith("/auth"))
      return pathname + search + hash;
  } catch {
    // Fall through to the home page.
  }
  return "/";
}

export const signInPath = (next) => `/auth?next=${encodeURIComponent(next)}`;

export const directionsURL = (latitude, longitude) =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
