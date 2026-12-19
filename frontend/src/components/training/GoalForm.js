import { useState } from "react";
import { createGoal } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useAction from "../../hooks/useAction";
import { ACTIVITIES } from "../../utils/sports";
import { goalTarget, goalUnit } from "../../utils/training";
import { ActionError } from "../ui";

export default function GoalForm({ onCreated }) {
  const { units } = usePreferences().preferences;
  const [metric, setMetric] = useState("sessions");
  const { busy, error, run } = useAction();
  const countsSessions = metric === "sessions";

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      await createGoal({
        title: form.get("title").trim(),
        sport: form.get("sport") || null,
        period: form.get("period"),
        metric,
        target: goalTarget(Number(form.get("target")), metric, units),
      });
      onCreated();
    });
  }

  return (
    <div className="detail-layout">
      <form className="panel panel-pad" onSubmit={submit}>
        <h2>Give your effort a direction.</h2>
        <div className="form-grid space-above">
          <label className="full">
            Goal name
            <input
              name="title"
              placeholder="Make time for three runs"
              minLength={2}
              maxLength={120}
              required
            />
          </label>
          <label>
            What counts?
            <select name="sport">
              <option value="">All activities</option>
              {ACTIVITIES.map((activity) => (
                <option key={activity}>{activity}</option>
              ))}
            </select>
          </label>
          <label>
            Repeat each
            <select name="period">
              <option value="weekly">Week</option>
              <option value="monthly">Month</option>
            </select>
          </label>
          <label>
            Measure
            <select
              value={metric}
              onChange={(event) => setMetric(event.target.value)}
            >
              <option value="sessions">Number of sessions</option>
              <option value="distance_m">Distance</option>
              <option value="duration_sec">Time moving</option>
            </select>
          </label>
          <label>
            Target ({goalUnit(metric, units)})
            <input
              name="target"
              type="number"
              min={countsSessions ? 1 : 0.1}
              step={countsSessions ? 1 : 0.1}
              placeholder={countsSessions ? "3" : "30"}
              required
            />
          </label>
        </div>
        <ActionError message={error} />
        <button className="button primary space-above" disabled={busy}>
          {busy ? "Saving…" : "Set my goal"}
        </button>
      </form>
      <aside className="form-explainer">
        <h2>Your effort counts.</h2>
        <p>
          Progress updates from the activities in your training log. Weekly
          goals start on Monday in your browser’s timezone. Monthly goals start
          on the first of the month.
        </p>
        <p>
          You choose the target. You can change direction whenever you need to.
        </p>
      </aside>
    </div>
  );
}
