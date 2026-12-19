import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PlusIcon } from "@heroicons/react/24/outline";
import { deleteWorkout, getWorkouts } from "../api";
import ActivityTimer from "../components/training/ActivityTimer";
import TrainingLog from "../components/training/TrainingLog";
import WeekChart from "../components/training/WeekChart";
import {
  ActionError,
  AuthGate,
  EmptyState,
  Metric,
  PageHeader,
  ResourceState,
  SectionTitle,
  SegmentedControl,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { downloadJSON } from "../utils/files";
import { inPeriod, totalWorkouts } from "../utils/training";
import { distanceUnit, distanceValue } from "../utils/units";

const PERIODS = [
  [7, "Last 7 days"],
  [30, "Last 30 days"],
  [0, "All time"],
];

function Totals({ workouts }) {
  const { units } = usePreferences().preferences;
  const { count, metres, minutes } = totalWorkouts(workouts);
  return (
    <div className="metrics-grid">
      <Metric label="Activities" value={count} caption="Recorded by you" />
      <Metric
        label="Distance"
        value={distanceValue(metres, units)}
        unit={distanceUnit(units)}
        caption="Across your activities"
      />
      <Metric
        label="Time spent"
        value={Math.round(minutes)}
        unit="min"
        caption="Every minute counts"
      />
    </div>
  );
}

function Activity() {
  const { user } = useAuth();
  const { state } = useLocation();
  const [days, setDays] = useState(7);
  const resource = useResource(`workouts:${user.id}`, getWorkouts);
  const { error, run } = useAction();
  const all = resource.data?.workouts || [];
  const workouts = inPeriod(all, days);

  return (
    <ResourceState resource={resource}>
      {state?.saved && (
        <p role="status" className="notice success">
          Activity saved. Your training log is up to date.
        </p>
      )}
      <div className="toolbar spread">
        <SegmentedControl options={PERIODS} value={days} onChange={setDays} />
        <button
          className="button secondary"
          disabled={!all.length}
          onClick={() => downloadJSON("playaxis-activities.json", all)}
        >
          Export activities
        </button>
      </div>
      <div className="page-stack">
        <ActivityTimer />
        <Totals workouts={workouts} />
        <section className="panel panel-pad">
          <SectionTitle title="Your last seven days">
            <span className="small muted">Minutes moving</span>
          </SectionTitle>
          <WeekChart workouts={all} />
        </section>
        <section className="panel">
          <div className="panel-pad">
            <h2>Your training log</h2>
          </div>
          <ActionError message={error} />
          {workouts.length ? (
            <TrainingLog
              workouts={workouts}
              onDelete={(workout) =>
                run(async () => {
                  await deleteWorkout(workout.id);
                  resource.reload({ invalidate: false });
                })
              }
            />
          ) : (
            <EmptyState
              title="Make your first mark"
              action={
                <Link className="button primary" to="/log-workout">
                  Log an activity
                </Link>
              }
            >
              Your activities will appear here. A walk, a ride or a quick
              practice session is a good place to start.
            </EmptyState>
          )}
        </section>
      </div>
    </ResourceState>
  );
}

export default function ActivityPage() {
  return (
    <>
      <PageHeader
        eyebrow="Progress, at your pace"
        title="My activity"
        description="A little perspective on the effort you’re putting in."
      >
        <Link to="/log-workout" className="button primary">
          <PlusIcon />
          Log activity
        </Link>
      </PageHeader>
      <AuthGate>
        <Activity />
      </AuthGate>
    </>
  );
}
