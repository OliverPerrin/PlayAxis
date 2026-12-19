import { render, screen } from "@testing-library/react";
import App from "../App";
import { clearCache } from "../api";

const RUNNER = { id: 1, username: "Runner", email: "runner@example.com" };

// An API with nothing in it yet. The first matching path wins.
const EMPTY_API = {
  "/auth/me": RUNNER,
  "/weather": {
    current: {
      temperature_c: 20,
      temperature_f: 68,
      weather_code: 0,
      description: "Clear sky",
      windspeed_kmh: 4,
      windspeed_mph: 2.5,
    },
    hourly: [],
  },
  "/discovery/events": { events: [] },
  "/events": { events: [], total: 0, sources: [], unavailable: [] },
  "/standings": { tables: [], coverage: "Test fixture" },
  "/sports/": { upcoming: [], recent: [] },
  "/sports": { sports: [] },
  "/community": { posts: [] },
  "/places": { places: [] },
  "/sessions": { events: [] },
  "/clubs": { clubs: [] },
  "/streams": { data: [] },
  "/workouts": { workouts: [] },
  "/goals": { goals: [] },
};

/**
 * Replaces the API. `replies` maps part of a path to its JSON, or to a
 * function of the request that returns it; they come before the empty API.
 */
export function mockApi(replies = {}) {
  const routes = [...Object.entries(replies), ...Object.entries(EMPTY_API)];
  global.fetch = jest.fn(async (url, options) => {
    const [, reply] = routes.find(([path]) => url.includes(path)) || [];
    const data =
      typeof reply === "function"
        ? await reply({
            method: options.method || "GET",
            body: options.body && JSON.parse(options.body),
          })
        : reply;
    return { ok: true, status: 200, json: async () => data ?? {} };
  });
}

/** Opens the app at `path`, as a guest unless `signedIn`, and waits for it. */
export async function openApp(path, { signedIn = false } = {}) {
  if (signedIn) localStorage.setItem("token", "test-token");
  window.history.replaceState({}, "", path);
  render(<App />);
  await screen.findByRole("heading", { level: 1 });
}

export function resetApp() {
  localStorage.clear();
  clearCache();
  mockApi();
}
