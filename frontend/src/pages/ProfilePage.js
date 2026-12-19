import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProfile, updateInterests, updateProfile } from "../api";
import {
  ActionError,
  AuthGate,
  PageHeader,
  ResourceState,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { initials } from "../utils/text";

const INTERESTS = [
  "running",
  "cycling",
  "swimming",
  "football",
  "basketball",
  "american football",
  "baseball",
  "ice hockey",
  "motorsport",
  "tennis",
  "skiing",
  "esports",
  "walking",
  "hiking",
  "strength",
];

function InterestFields({ chosen }) {
  return (
    <fieldset className="interests">
      <legend>Sports you enjoy</legend>
      <div className="two-columns">
        {INTERESTS.map((interest) => (
          <label key={interest} className="check-label">
            <input
              type="checkbox"
              name="interests"
              value={interest}
              defaultChecked={chosen.some(({ name }) => name === interest)}
            />
            {interest}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ProfileForm({ profile }) {
  const { user, refresh } = useAuth();
  const [isSaved, setIsSaved] = useState(false);
  const { busy, error, run } = useAction();

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsSaved(false);
    run(async () => {
      await updateProfile({ full_name: form.get("name").trim() });
      await updateInterests(form.getAll("interests"));
      await refresh();
      setIsSaved(true);
    });
  }

  return (
    <form className="panel panel-pad" onSubmit={submit}>
      <div className="post-head">
        <div className="avatar large">{initials(user.username)}</div>
        <div>
          <h2>{user.username}</h2>
          <p className="small muted">Your corner of PlayAxis</p>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Username / display name
          <input
            name="name"
            minLength={2}
            maxLength={60}
            defaultValue={profile.full_name || user.username}
            autoComplete="nickname"
            required
          />
        </label>
        <label>
          Email
          <input value={user.email} readOnly autoComplete="email" />
          <span className="field-help">Your email sign-in stays the same</span>
        </label>
      </div>
      <InterestFields chosen={profile.interests || []} />
      <ActionError message={error} />
      {isSaved && (
        <p className="notice success" role="status">
          Your profile has been updated. You can sign in with your updated
          username or your email.
        </p>
      )}
      <button className="button primary space-above" disabled={busy}>
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const resource = useResource(`profile:${user.id}`, getProfile);
  return (
    <ResourceState resource={resource}>
      {resource.data && (
        <div className="detail-layout">
          <ProfileForm profile={resource.data} />
          <aside className="panel panel-pad align-start">
            <h3>Your account</h3>
            <p className="source-note space-below">
              Your workouts stay private. Your community posts use your display
              name.
            </p>
            <button
              className="button secondary"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              Sign out
            </button>
          </aside>
        </div>
      )}
    </ResourceState>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="Your PlayAxis"
        title="My profile"
        description="A few details to make this place feel like yours."
      />
      <AuthGate>
        <Profile />
      </AuthGate>
    </>
  );
}
