import { Link } from "react-router-dom";
import { getRecommendations } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import useResource from "../../hooks/useResource";

/** Up to three suggestions based on what this person has and hasn't done. */
export default function NextSteps() {
  const { user } = useAuth();
  const resource = useResource(
    `recommendations:${user.id}`,
    getRecommendations,
  );
  const steps = resource.data?.recommendations || [];
  if (!steps.length) return null;
  return (
    <section className="recommendation-strip" aria-label="Suggested next steps">
      {steps.slice(0, 3).map(({ path, title, reason }) => (
        <Link key={path} to={path}>
          <strong>{title}</strong>
          <span>{reason}</span>
        </Link>
      ))}
    </section>
  );
}
