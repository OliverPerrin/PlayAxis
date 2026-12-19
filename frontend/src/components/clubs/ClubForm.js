import { useNavigate } from "react-router-dom";
import { createClub } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useAction from "../../hooks/useAction";
import { cityName } from "../../utils/places";
import { ACTIVITIES } from "../../utils/sports";
import { ActionError } from "../ui";

export default function ClubForm({ defaultActivity }) {
  const { location } = usePreferences().preferences;
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  function submit(event) {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      const club = await createClub(details);
      navigate(`/clubs/${club.id}`);
    });
  }

  return (
    <form className="panel panel-pad space-below" onSubmit={submit}>
      <h2>Start something good.</h2>
      <div className="form-grid space-above">
        <label>
          Group name
          <input
            name="name"
            minLength={3}
            maxLength={100}
            placeholder="A name people will remember"
            required
          />
        </label>
        <label>
          Activity
          <select name="sport" defaultValue={defaultActivity || "running"}>
            {ACTIVITIES.map((activity) => (
              <option key={activity}>{activity}</option>
            ))}
          </select>
        </label>
        <label className="full">
          City or town
          <input
            name="city"
            defaultValue={cityName(location)}
            minLength={2}
            maxLength={100}
            required
          />
        </label>
        <label className="full">
          What’s the group about?
          <textarea
            name="description"
            minLength={10}
            maxLength={2000}
            rows={3}
            placeholder="Who it’s for, what you enjoy, and what joining will feel like."
            required
          />
        </label>
      </div>
      <ActionError message={error} />
      <button className="button primary space-above" disabled={busy}>
        {busy ? "Creating…" : "Create group"}
      </button>
      <p className="source-note">
        Group details are public. Membership names are visible to other members.
      </p>
    </form>
  );
}
