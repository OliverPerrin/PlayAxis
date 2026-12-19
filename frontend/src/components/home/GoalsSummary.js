import { Link } from "react-router-dom";
import { getGoals } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { goalAmount, goalUnit } from "../../utils/training";
import ProgressBar from "../training/ProgressBar";

export default function GoalsSummary() {
  const { user } = useAuth();
  const { units } = usePreferences().preferences;
  const resource = useResource(`home-goals:${user.id}`, getGoals);
  const goals = resource.data?.goals || [];
  return (
    <section className="panel panel-pad">
      <h2>Your goals</h2>
      {goals.slice(0, 2).map(({ id, title, metric, ...goal }) => (
        <div key={id} className="space-above">
          <h3>{title}</h3>
          <ProgressBar label={title} percent={goal.percent} />
          <p className="small muted">
            {goalAmount(goal.progress, metric, units)} /{" "}
            {goalAmount(goal.target, metric, units)} {goalUnit(metric, units)}
          </p>
        </div>
      ))}
      {!goals.length && (
        <p className="muted small space-above">
          Choose a weekly or monthly target.
        </p>
      )}
      <Link className="text-link block-link" to="/goals">
        {goals.length ? "View all goals" : "Set your first goal"}
      </Link>
    </section>
  );
}
