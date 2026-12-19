import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { signInPath } from "../../utils/links";
import { Loading } from "./states";

/** Shows its children to signed-in people and an invitation to everyone else. */
export default function AuthGate({ title = "Make it personal", children }) {
  const { user, loading } = useAuth();
  const { pathname, search, hash, state } = useLocation();
  if (loading) return <Loading text="Restoring your session" />;
  if (user) return children;

  const path = signInPath(pathname + search + hash);
  const linkState = { returnState: state };
  return (
    <section className="panel auth-gate">
      <p className="eyebrow">Your PlayAxis</p>
      <h2>{title}</h2>
      <p>Sign in to save your training and follow your progress.</p>
      <div className="form-actions">
        <Link className="button primary" to={path} state={linkState}>
          Sign in
        </Link>
        <Link
          className="button secondary"
          to={`${path}&mode=register`}
          state={linkState}
        >
          Create an account
        </Link>
      </div>
    </section>
  );
}
