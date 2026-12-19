import { fireEvent, screen } from "@testing-library/react";
import { mockApi, openApp, resetApp } from "../testing/app";

const SAVED = "Activity saved. Your training log is up to date.";

/** An API that keeps one workout, and what was last sent to it. */
function mockWorkouts(stored) {
  const log = { stored, sent: null };
  mockApi({
    "/workouts": ({ method, body }) => {
      if (method !== "GET") {
        log.sent = body;
        log.stored = { id: 77, ...log.stored, ...body };
      }
      return { workouts: log.stored ? [log.stored] : [], ...log.stored };
    },
  });
  return log;
}

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(resetApp);

test("a new activity is stored in seconds and metres", async () => {
  const log = mockWorkouts();
  await openApp("/log-workout", { signedIn: true });
  await screen.findByLabelText("Duration (minutes)");
  type("Duration (minutes)", "30");
  type("Distance (km)", "5");
  press("Save activity");
  expect(await screen.findByText(SAVED)).toBeInTheDocument();
  expect(log.sent).toMatchObject({ duration_sec: 1800, distance_m: 5000 });
  expect(window.location.pathname).toBe("/mystats");
});

test("editing only the notes keeps the exact time and distance", async () => {
  const original = {
    id: 77,
    sport: "running",
    started_at: "2026-01-15T12:15:43Z",
    duration_sec: 1801,
    distance_m: 5000.125,
    notes: "Original",
    units: { system: "metric", pace_mode: "time_per_distance" },
  };
  const log = mockWorkouts(original);
  localStorage.setItem(
    "playaxis.preferences",
    JSON.stringify({
      units: "imperial",
      location: { name: "London", latitude: 51.5, longitude: -0.12 },
    }),
  );
  await openApp("/log-workout?edit=77", { signedIn: true });
  await screen.findByLabelText("How did it go?");
  type("How did it go?", "Only these notes changed");
  press("Save changes");
  await screen.findByText(SAVED);
  const { id, ...unchanged } = original;
  expect(log.sent).toEqual({ ...unchanged, notes: "Only these notes changed" });
});

test("a timed activity keeps the moment it really started", async () => {
  const log = mockWorkouts();
  const started = encodeURIComponent("2026-01-01T23:50:43Z");
  await openApp(`/log-workout?duration=1800&started=${started}`, {
    signedIn: true,
  });
  await screen.findByRole("button", { name: "Save activity" });
  press("Save activity");
  await screen.findByText(SAVED);
  expect(log.sent).toMatchObject({
    duration_sec: 1800,
    started_at: "2026-01-01T23:50:43.000Z",
  });
});
