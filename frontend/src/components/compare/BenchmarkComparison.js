import { useState } from "react";
import { compareWithBenchmark, getBenchmarks } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useAction from "../../hooks/useAction";
import useResource from "../../hooks/useResource";
import { formatDate } from "../../utils/dates";
import { distanceUnitName, metresPerUnit } from "../../utils/units";
import { ActionError, ExternalLink, ResourceState } from "../ui";

// A race covers a set distance, so times are compared. The cycling hour record
// covers a set time, so distances are.
const EVENTS = {
  running: { name: "Running · 5,000 m", prompt: "Your 5 km time" },
  cycling: {
    name: "Track cycling · One hour",
    prompt: "Your one-hour distance",
    comparesDistance: true,
  },
  swimming: {
    name: "Swimming · 400 m freestyle",
    prompt: "Your 400 m freestyle time",
  },
};

function formatPerformance({ distance_m, time_sec }, comparesDistance) {
  if (comparesDistance) return `${distance_m / 1000} km in one hour`;
  const seconds = (time_sec % 60).toFixed(2).padStart(5, "0");
  return `${Math.floor(time_sec / 60)}:${seconds}`;
}

function TimeFields() {
  return (
    <div className="form-grid space-above">
      <label>
        Minutes
        <input
          name="minutes"
          type="number"
          min="0"
          max="600"
          step="1"
          required
        />
      </label>
      <label>
        Seconds
        <input
          name="seconds"
          type="number"
          min="0"
          max="59.99"
          step="0.01"
          defaultValue="0"
          required
        />
      </label>
    </div>
  );
}

function DistanceField({ units }) {
  return (
    <label className="space-above">
      Distance in 60 minutes ({distanceUnitName(units)})
      <input
        name="distance"
        type="number"
        min="0.1"
        max="1000"
        step="0.01"
        required
      />
    </label>
  );
}

function Result({ metric, comparesDistance }) {
  const { user_value, athlete_value, delta, ratio } = metric;
  const share = ((user_value / athlete_value) * 100).toFixed(1);
  const difference = `${Math.abs(delta).toFixed(2)} seconds ${delta >= 0 ? "longer" : "shorter"}`;
  return (
    <div className="benchmark space-above" role="status">
      <h3>
        {comparesDistance ? `${share}% of the reference distance` : difference}
      </h3>
      <p className="source-note">
        {comparesDistance
          ? "Both distances cover exactly one hour."
          : `Your entered time is ${ratio.toFixed(2)} times the reference time.`}
      </p>
    </div>
  );
}

/** One sport's form beside the performance it is compared with. */
function Benchmark({ sport, athletes }) {
  const { units } = usePreferences().preferences;
  const { prompt, comparesDistance } = EVENTS[sport];
  const [athleteId, setAthleteId] = useState(athletes[0].id);
  const [metric, setMetric] = useState(null);
  const { busy, error, run } = useAction();
  const athlete = athletes.find(({ id }) => id === athleteId);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name) => Number(form.get(name));
    const user_metrics = comparesDistance
      ? { distance_m: read("distance") * metresPerUnit(units) }
      : { time_sec: read("minutes") * 60 + read("seconds") };
    run(async () => {
      const { metrics } = await compareWithBenchmark({
        sport,
        athlete_id: athlete.id,
        user_metrics,
      });
      setMetric(metrics[0]);
    });
  }

  return (
    <div className="two-columns">
      <form
        className="panel panel-pad"
        onSubmit={submit}
        onChange={() => setMetric(null)}
      >
        <h2>{prompt}</h2>
        <p className="source-note space-below">
          Compare the same distance or duration with a published historical
          performance.
        </p>
        <fieldset disabled={busy}>
          <label>
            Reference performance
            <select
              value={athlete.id}
              onChange={(event) => setAthleteId(event.target.value)}
            >
              {athletes.map(({ id, name, date }) => (
                <option key={id} value={id}>
                  {name} · {date}
                </option>
              ))}
            </select>
          </label>
          {comparesDistance ? <DistanceField units={units} /> : <TimeFields />}
          <button className="button primary space-above">
            {busy ? "Comparing…" : "Compare performance"}
          </button>
        </fieldset>
        <ActionError message={error} />
      </form>
      <section className="panel panel-pad">
        <p className="eyebrow">A HISTORICAL PERFORMANCE</p>
        <h2>{athlete.name}</h2>
        <p className="muted">
          {athlete.venue} · {formatDate(athlete.date, { year: "numeric" })}
        </p>
        <div className="goal-number space-below">
          {formatPerformance(athlete, comparesDistance)}
        </div>
        <ExternalLink href={athlete.source}>
          Read the original source
        </ExternalLink>
        {metric && (
          <Result metric={metric} comparesDistance={comparesDistance} />
        )}
        <p className="source-note">
          These are dated race performances. Course, equipment, pool length and
          conditions affect comparisons. The result describes the mathematical
          difference between the two performances.
        </p>
      </section>
    </div>
  );
}

export default function BenchmarkComparison() {
  const [sport, setSport] = useState("running");
  const resource = useResource(`benchmarks:${sport}`, () =>
    getBenchmarks(sport),
  );
  const athletes = resource.data?.athletes || [];
  return (
    <div className="page-stack">
      <div className="toolbar">
        <label>
          Choose a sport
          <select
            value={sport}
            onChange={(event) => setSport(event.target.value)}
          >
            {Object.entries(EVENTS).map(([key, { name }]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ResourceState resource={resource}>
        {athletes.length > 0 && (
          <Benchmark key={sport} sport={sport} athletes={athletes} />
        )}
      </ResourceState>
    </div>
  );
}
