import {
  formatPace,
  goalAmount,
  goalTarget,
  inPeriod,
  totalWorkouts,
} from "./training";

test("training totals use recorded data and preserve zero distances", () => {
  const data = [
    { duration_sec: 600, distance_m: 0 },
    { duration_sec: 1200, distance_m: 5000 },
  ];
  expect(totalWorkouts(data)).toEqual({ count: 2, minutes: 30, metres: 5000 });
  expect(formatPace({ duration_sec: 1500, distance_m: 5000 }, "metric")).toBe(
    "5:00 /km",
  );
  expect(formatPace({ duration_sec: 300, distance_m: null }, "metric")).toBe(
    "No distance",
  );
});

test("pace carries rounded seconds into the next minute", () => {
  const workout = { duration_sec: 1799, distance_m: 5000 };
  expect(formatPace(workout, "metric")).toBe("6:00 /km");
});

test("period filter excludes future and old sessions", () => {
  const now = Date.now();
  const items = [
    { started_at: new Date(now - 3600000).toISOString() },
    { started_at: new Date(now - 9 * 86400000).toISOString() },
    { started_at: new Date(now + 86400000).toISOString() },
  ];
  expect(inPeriod(items, 7)).toHaveLength(1);
});

test("goal targets survive the trip through display units", () => {
  const stored = goalTarget(10, "distance_m", "imperial");
  expect(stored).toBeCloseTo(16093.44);
  expect(goalAmount(stored, "distance_m", "imperial")).toBe("10");
  expect(goalTarget(30, "duration_sec", "metric")).toBe(1800);
});
