import { browserTimeZone } from "../utils/dates";
import { cached, post, put, remove } from "./client";

const PAGE_SIZE = 200;

export async function getWorkouts() {
  const workouts = [];
  while (true) {
    const page = await cached(
      `/workouts?limit=${PAGE_SIZE}&skip=${workouts.length}`,
      15000,
    );
    workouts.push(...page.workouts);
    if (page.workouts.length < PAGE_SIZE) return { workouts };
  }
}
export const getWorkout = (id) => cached(`/workouts/${id}`, 15000);
export const createWorkout = (workout) => post("/workouts", workout);
export const updateWorkout = (id, workout) => put(`/workouts/${id}`, workout);
export const deleteWorkout = (id) => remove(`/workouts/${id}`);

export const getGoals = () =>
  cached(`/goals?tz=${encodeURIComponent(browserTimeZone())}`, 30000);
export const createGoal = (goal) => post("/goals", goal);
export const deleteGoal = (id) => remove(`/goals/${id}`);

export const getBenchmarks = (sport) => cached(`/athletes/${sport}`);
export const compareWithBenchmark = (comparison) =>
  post("/athletes/compare", comparison);
