import { Link } from "react-router-dom";
import { getWorkouts } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { inPeriod, totalWorkouts } from "../../utils/training";
import { distanceUnit, distanceValue } from "../../utils/units";
import { Metric, ResourceState, SectionTitle } from "../ui";

export default function WeekSummary() {
  const { user } = useAuth();
  const { units } = usePreferences().preferences;
  const resource = useResource(`workouts:${user.id}`, getWorkouts);
  const { loading, error, data } = resource;
  const { count, metres, minutes } = totalWorkouts(
    inPeriod(data?.workouts || [], 7),
  );
  return (
    <section>
      <SectionTitle title="This week">
        <Link className="text-link" to="/mystats">
          View activity
        </Link>
      </SectionTitle>
      {error ? (
        <ResourceState resource={resource} />
      ) : (
        <div className="metrics-grid">
          <Metric
            label="Activities"
            value={loading ? "…" : count}
            caption="Last 7 days"
          />
          <Metric
            label="Distance"
            value={loading ? "…" : distanceValue(metres, units)}
            unit={distanceUnit(units)}
          />
          <Metric
            label="Time spent"
            value={loading ? "…" : Math.round(minutes)}
            unit="min"
          />
        </div>
      )}
    </section>
  );
}
