import { useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createWorkout, getWorkout, updateWorkout } from "../api";
import { clearActivityTimer } from "../components/training/ActivityTimer";
import {
  ActionError,
  AuthGate,
  PageHeader,
  ResourceState,
} from "../components/ui";
import { usePreferences } from "../contexts/PreferencesContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { toInputValue } from "../utils/dates";
import { ACTIVITIES } from "../utils/sports";
import { capitalise } from "../utils/text";
import { distanceUnitName, metresPerUnit } from "../utils/units";

const LONGEST_ACTIVITY = 7 * 24 * 60 * 60; // Seconds
const LONGEST_DISTANCE = 10_000_000; // Metres

/** The time the activity timer passes on in the address, if it is usable. */
function readTimer(params) {
  const duration = Number(params.get("duration"));
  if (!(duration > 0 && duration <= LONGEST_ACTIVITY)) return null;
  const started = params.get("started")
    ? new Date(params.get("started"))
    : new Date(Date.now() - duration * 1000);
  if (!(started <= new Date())) return null;
  return { started_at: started.toISOString(), duration_sec: duration };
}

/**
 * The form rounds what it shows, to minutes and two decimals. Fields nobody
 * edited therefore keep the exact value they started with.
 */
function readForm(form, { edited, initial, unitSystem }) {
  const started = new Date(form.get("started"));
  const minutes = Number(form.get("duration"));
  const distance = form.get("distance");
  if (!(minutes > 0) || started > new Date())
    throw new Error("Enter a positive duration and a start time in the past.");
  const unlessUntouched = (field, stored, value) =>
    stored === undefined || edited.has(field) ? value : stored;
  return {
    sport: form.get("sport"),
    notes: form.get("notes") || null,
    started_at: unlessUntouched(
      "started",
      initial?.started_at,
      started.toISOString(),
    ),
    duration_sec: unlessUntouched(
      "duration",
      initial?.duration_sec,
      Math.round(minutes * 60),
    ),
    distance_m: unlessUntouched(
      "distance",
      initial?.distance_m,
      distance === "" ? null : Number(distance) * metresPerUnit(unitSystem),
    ),
    units: unlessUntouched("distance", initial?.units, {
      ...initial?.units,
      system: unitSystem,
    }),
  };
}

/** `initial` is the workout being edited, or the timer's start and duration. */
function WorkoutForm({ id, initial }) {
  const { units } = usePreferences().preferences;
  const navigate = useNavigate();
  const { busy, error, run } = useAction();
  const edited = useRef(new Set());

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const workout = readForm(form, {
        edited: edited.current,
        initial,
        unitSystem: units,
      });
      if (id) await updateWorkout(id, workout);
      else {
        await createWorkout(workout);
        if (initial) clearActivityTimer();
      }
      navigate("/mystats", { state: { saved: true } });
    });
  }

  return (
    <div className="activity-form-layout">
      <form
        className="panel panel-pad"
        onSubmit={submit}
        onChange={(event) => edited.current.add(event.target.name)}
      >
        <div className="section-title">
          <h2>Activity details</h2>
        </div>
        <div className="form-grid">
          <label>
            Activity
            <select name="sport" defaultValue={initial?.sport || "running"}>
              {ACTIVITIES.map((activity) => (
                <option key={activity} value={activity}>
                  {capitalise(activity)}
                </option>
              ))}
            </select>
          </label>
          <label>
            When did you start?
            <input
              name="started"
              type="datetime-local"
              defaultValue={toInputValue(
                initial ? new Date(initial.started_at) : new Date(),
              )}
              max={toInputValue()}
              required
            />
          </label>
          <label>
            Duration (minutes)
            <input
              name="duration"
              type="number"
              min="0.01"
              max={LONGEST_ACTIVITY / 60}
              step="any"
              placeholder="30"
              defaultValue={initial && initial.duration_sec / 60}
              required
            />
          </label>
          <label>
            Distance ({distanceUnitName(units)})
            <input
              name="distance"
              type="number"
              min="0"
              max={Math.floor(LONGEST_DISTANCE / metresPerUnit(units))}
              step="0.01"
              placeholder="Optional"
              defaultValue={
                initial?.distance_m != null
                  ? Number(
                      (initial.distance_m / metresPerUnit(units)).toFixed(2),
                    )
                  : undefined
              }
            />
          </label>
          <label className="full">
            How did it go?
            <textarea
              name="notes"
              maxLength={2000}
              rows={4}
              defaultValue={initial?.notes || ""}
              placeholder="A good route, a new personal best, or simply getting it done."
            />
          </label>
        </div>
        <ActionError message={error} />
        <div className="form-actions">
          <button className="button primary" disabled={busy}>
            {busy ? "Saving activity…" : id ? "Save changes" : "Save activity"}
          </button>
          <span className="small muted">Private to you</span>
          <Link className="button secondary" to="/mystats">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

function EditWorkout({ id }) {
  const resource = useResource(`edit-workout:${id}`, () => getWorkout(id));
  if (resource.loading || resource.error)
    return <ResourceState resource={resource} />;
  return <WorkoutForm key={id} id={id} initial={resource.data} />;
}

export default function LogWorkoutPage() {
  const [params] = useSearchParams();
  const editId = params.get("edit");
  return (
    <>
      <PageHeader
        eyebrow="Keep the momentum"
        title={editId ? "Edit your activity" : "Log an activity"}
      />
      <AuthGate title="Your training deserves a home">
        {editId ? (
          <EditWorkout id={editId} />
        ) : (
          <WorkoutForm initial={readTimer(params)} />
        )}
      </AuthGate>
    </>
  );
}
