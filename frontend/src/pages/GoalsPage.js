import { useState } from "react";
import { Link } from "react-router-dom";
import { PlusIcon } from "@heroicons/react/24/outline";
import { deleteGoal, getGoals } from "../api";
import GoalForm from "../components/training/GoalForm";
import ProgressBar from "../components/training/ProgressBar";
import {
  ActionError,
  AuthGate,
  ConfirmButton,
  EmptyPanel,
  PageHeader,
  ResourceState,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { goalAmount, goalUnit } from "../utils/training";

function GoalCard({ goal, onRemove }) {
  const { units } = usePreferences().preferences;
  const { title, period, sport, metric, progress, target, percent } = goal;
  return (
    <article className="panel goal-card">
      <header>
        <p className="eyebrow">
          {period} · {sport || "All activities"}
        </p>
        <ConfirmButton
          label="Remove"
          confirmLabel="Remove goal"
          onConfirm={onRemove}
        />
      </header>
      <h2>{title}</h2>
      <div className="goal-number">
        {goalAmount(progress, metric, units)}
        <small>
          / {goalAmount(target, metric, units)} {goalUnit(metric, units)}
        </small>
      </div>
      <ProgressBar label={title} percent={percent} />
      <p className="small muted">
        {percent >= 100
          ? "Goal reached. Keep the momentum."
          : `${Math.round(percent)}% of the way there.`}
      </p>
      <Link className="text-link block-link" to="/log-workout">
        Log an activity
      </Link>
    </article>
  );
}

function Goals() {
  const { user } = useAuth();
  const resource = useResource(`goals:${user.id}`, getGoals);
  const [adding, setAdding] = useState(false);
  const { error, run } = useAction();
  const goals = resource.data?.goals || [];
  const refresh = () => resource.reload({ invalidate: false });

  return (
    <div className="page-stack">
      <div className="section-title">
        <p className="muted">Small commitments. Visible progress.</p>
        <button
          className="button primary"
          onClick={() => setAdding((current) => !current)}
        >
          <PlusIcon />
          {adding ? "Close goal form" : "Create a goal"}
        </button>
      </div>
      {adding && (
        <GoalForm
          onCreated={() => {
            setAdding(false);
            refresh();
          }}
        />
      )}
      <ActionError message={error} />
      <ResourceState resource={resource}>
        {goals.length ? (
          <div className="goal-grid">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onRemove={() =>
                  run(async () => {
                    await deleteGoal(goal.id);
                    refresh();
                  })
                }
              />
            ))}
          </div>
        ) : (
          <EmptyPanel
            title="Start with something you can show up for."
            action={
              <button
                className="button primary"
                onClick={() => setAdding(true)}
              >
                Set your first goal
              </button>
            }
          >
            Three sessions a week, a little more walking, or an hour in the
            pool. Make it yours.
          </EmptyPanel>
        )}
      </ResourceState>
    </div>
  );
}

export default function GoalsPage() {
  return (
    <>
      <PageHeader
        eyebrow="03 / TRAIN"
        title="A goal of your own."
        description="Give your week a little direction, then let your recorded activities tell the story."
      />
      <AuthGate title="Your goals. Your pace.">
        <Goals />
      </AuthGate>
    </>
  );
}
