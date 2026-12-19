import { useState } from "react";
import { Link } from "react-router-dom";
import { getWorkouts } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { formatDate } from "../../utils/dates";
import { formatPace } from "../../utils/training";
import { formatDistance } from "../../utils/units";
import { EmptyPanel, ResourceState } from "../ui";

function WorkoutPicker({ label, workouts, value, onChange }) {
  return (
    <section className="panel panel-pad">
      <label>
        {label}
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Choose a session</option>
          {workouts.map(({ id, sport, started_at, duration_sec }) => (
            <option key={id} value={id}>
              {sport} · {formatDate(started_at)} ·{" "}
              {Math.round(duration_sec / 60)} min
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}

function caveat(first, second) {
  if (first.id === second.id) return "You selected the same activity twice.";
  if (first.sport !== second.sport)
    return "These sessions are different sports. Pace is shown for reference.";
  return "Different routes, conditions and distances affect pace. Use the comparison as context for your own progress.";
}

function ComparisonTable({ first, second }) {
  const { units } = usePreferences().preferences;
  const rows = [
    ["Sport", ({ sport }) => sport],
    ["Duration", (workout) => `${(workout.duration_sec / 60).toFixed(1)} min`],
    ["Distance", (workout) => formatDistance(workout.distance_m, units)],
    ["Average pace", (workout) => formatPace(workout, units)],
  ];
  return (
    <section className="panel">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Measure</th>
              <th>First activity</th>
              <th>Second activity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([measure, read]) => (
              <tr key={measure}>
                <td>{measure}</td>
                {[read(first), read(second)].map((value, index) => (
                  <td
                    key={index}
                    className={measure === "Sport" ? "activity-title" : ""}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="source-note panel-note">{caveat(first, second)}</p>
    </section>
  );
}

/** Puts two of someone's own activities side by side. */
export default function SessionComparison() {
  const { user } = useAuth();
  const resource = useResource(`compare:${user.id}`, getWorkouts);
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const workouts = resource.data?.workouts || [];
  const find = (id) => workouts.find((workout) => String(workout.id) === id);
  const first = find(firstId);
  const second = find(secondId);

  return (
    <ResourceState resource={resource}>
      {workouts.length < 2 ? (
        <EmptyPanel
          title="Two activities tell a story"
          action={
            <Link className="button primary" to="/log-workout">
              Log an activity
            </Link>
          }
        >
          Record at least two sessions, then compare distance, duration and
          pace.
        </EmptyPanel>
      ) : (
        <div className="page-stack">
          <div className="two-columns">
            <WorkoutPicker
              label="First activity"
              workouts={workouts}
              value={firstId}
              onChange={setFirstId}
            />
            <WorkoutPicker
              label="Second activity"
              workouts={workouts}
              value={secondId}
              onChange={setSecondId}
            />
          </div>
          {first && second && <ComparisonTable first={first} second={second} />}
        </div>
      )}
    </ResourceState>
  );
}
