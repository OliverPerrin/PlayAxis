import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { register } from "../api";
import { ActionError, CourtLines, Loading } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import useAction from "../hooks/useAction";
import { safeReturnPath } from "../utils/links";

const COPY = {
  signIn: {
    title: "Good to have you back.",
    intro: "Sign in to pick up where you left off.",
    submit: "Sign in",
    question: "New to PlayAxis?",
    alternative: "Create an account",
  },
  register: {
    title: "Make it your own.",
    intro: "Create an account to record activities and join the community.",
    submit: "Create account",
    question: "Already have an account?",
    alternative: "Sign in",
  },
};

function Welcome() {
  return (
    <div className="auth-art court court-train">
      <CourtLines kind="train" />
      <p className="eyebrow">Your pace. Your progress.</p>
      <h2>
        Show up
        <br />
        for yourself.
      </h2>
      <p>
        A little effort today.
        <br />A story worth keeping tomorrow.
      </p>
    </div>
  );
}

function SignInFields() {
  return (
    <>
      <label>
        Email or username
        <input
          name="identifier"
          autoComplete="username"
          placeholder="Email or username"
          required
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={72}
          placeholder="Your password"
          required
        />
      </label>
    </>
  );
}

function RegisterFields() {
  return (
    <>
      <label>
        Username
        <input
          name="username"
          autoComplete="username"
          minLength={2}
          maxLength={60}
          placeholder="Your name"
          required
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          placeholder="At least 8 characters"
          required
        />
      </label>
    </>
  );
}

function AuthForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const [success, setSuccess] = useState("");
  const { busy, error, run } = useAction();
  const isRegistering = params.get("mode") === "register";
  const copy = isRegistering ? COPY.register : COPY.signIn;
  const next = safeReturnPath(params.get("next"));

  // Keeps where to go next, and what that page was passed, between modes.
  const setMode = (mode) =>
    setParams({ ...(mode && { mode }), next }, { state });

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name) => form.get(name).trim();
    const password = form.get("password");
    setSuccess("");
    run(async () => {
      if (isRegistering) {
        await register(read("username"), read("email"), password);
        setSuccess(
          "Your account is ready. Sign in to start your training log.",
        );
        setMode(null);
      } else {
        await login(read("identifier"), password);
        navigate(next, { replace: true, state: state?.returnState });
      }
    });
  }

  return (
    <form
      className="auth-form"
      key={isRegistering ? "register" : "login"}
      onSubmit={submit}
    >
      <p className="eyebrow">Welcome to PlayAxis</p>
      <h1>{copy.title}</h1>
      <p>{copy.intro}</p>
      {success && (
        <p className="notice success" role="status">
          {success}
        </p>
      )}
      {isRegistering ? <RegisterFields /> : <SignInFields />}
      <ActionError message={error} />
      <button className="button primary" disabled={busy}>
        {busy ? "Please wait…" : copy.submit}
      </button>
      <p className="fine-print">
        By continuing, you agree to the <Link to="/terms">Terms</Link> and{" "}
        <Link to="/privacy">Privacy notice</Link>.
      </p>
      <div className="divider" />
      <p className="small muted">
        {copy.question}{" "}
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setSuccess("");
            setMode(isRegistering ? null : "register");
          }}
        >
          {copy.alternative}
        </button>
      </p>
      <Link className="text-link space-above" to="/events">
        Keep exploring without an account
      </Link>
    </form>
  );
}

export default function AuthPage() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to="/profile" replace />;
  return (
    <section className="panel auth-layout">
      <Welcome />
      <AuthForm />
    </section>
  );
}
