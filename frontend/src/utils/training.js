import {
  distanceUnit,
  distanceUnitName,
  distanceValue,
  metresPerUnit,
} from "./units";

export function totalWorkouts(workouts) {
  return workouts.reduce(
    (total, workout) => ({
      count: total.count + 1,
      minutes: total.minutes + workout.duration_sec / 60,
      metres: total.metres + (workout.distance_m || 0),
    }),
    { count: 0, minutes: 0, metres: 0 },
  );
}

/** Workouts from the last `days` calendar days, or all of them for 0. */
export function inPeriod(workouts, days) {
  if (!days) return workouts;
  const now = new Date();
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - days + 1);
  return workouts.filter((workout) => {
    const started = new Date(workout.started_at);
    return started >= from && started <= now;
  });
}

/** Minutes moved on each of the last seven days, oldest first. */
export function minutesByDay(workouts) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    const { minutes } = totalWorkouts(
      workouts.filter(
        (workout) =>
          new Date(workout.started_at).toDateString() === date.toDateString(),
      ),
    );
    return { date, minutes };
  });
}

/** Average pace: "5:00 /km". */
export function formatPace(workout, units) {
  if (!workout.distance_m) return "No distance";
  const seconds = Math.round(
    workout.duration_sec / (workout.distance_m / metresPerUnit(units)),
  );
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");
  return `${minutes}:${remainder} /${distanceUnit(units)}`;
}

/** A goal's target or progress in the unit people read it in. */
export function goalAmount(value, metric, units) {
  if (metric === "distance_m") return distanceValue(value, units);
  if (metric === "duration_sec") return Math.round(value / 60);
  return value;
}

export function goalUnit(metric, units) {
  if (metric === "distance_m") return distanceUnitName(units);
  return metric === "duration_sec" ? "minutes" : "sessions";
}

/** The reverse of `goalAmount`: what someone typed, as the API stores it. */
export function goalTarget(amount, metric, units) {
  if (metric === "distance_m") return amount * metresPerUnit(units);
  return metric === "duration_sec" ? amount * 60 : amount;
}
