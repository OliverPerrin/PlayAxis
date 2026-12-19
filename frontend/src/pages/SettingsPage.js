import { useState } from "react";
import { Link } from "react-router-dom";
import { getAccountExport } from "../api";
import LocationSearch from "../components/LocationSearch";
import { ActionError, PageHeader } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTheme } from "../contexts/ThemeContext";
import useAction from "../hooks/useAction";
import { downloadJSON } from "../utils/files";

function SettingsRow({ title, note, children }) {
  return (
    <div className="settings-row">
      <div>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  );
}

function PreferenceSettings() {
  const { theme, setTheme } = useTheme();
  const { preferences, update } = usePreferences();
  return (
    <section className="panel panel-pad">
      <h2>Your preferences</h2>
      <SettingsRow title="Appearance">
        <select
          aria-label="Appearance"
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </SettingsRow>
      <SettingsRow
        title="Distance & weather units"
        note="Activity, comparisons and weather."
      >
        <select
          aria-label="Units"
          value={preferences.units}
          onChange={(event) => update({ units: event.target.value })}
        >
          <option value="metric">Metric</option>
          <option value="imperial">Imperial</option>
        </select>
      </SettingsRow>
      <p className="source-note">
        Appearance, units, saved events and your chosen city are saved on this
        device.
      </p>
    </section>
  );
}

function LocationSettings({ onFeedback }) {
  const { preferences, update } = usePreferences();
  return (
    <section className="panel panel-pad">
      <h2>Your starting point</h2>
      <p className="muted small space-below">
        Weather and nearby places currently start in {preferences.location.name}
        . Choose a different city below.
      </p>
      <LocationSearch
        onSelect={(location) => {
          update({ location });
          onFeedback(`Starting location changed to ${location.name}.`);
        }}
      />
      <p className="source-note">
        City search by Open-Meteo and GeoNames. Your device’s precise location
        is requested only when you choose “Use my location”.
      </p>
    </section>
  );
}

function DataSettings({ onFeedback }) {
  const { user } = useAuth();
  const { preferences, saved, savedPlaces, followedTeams } = usePreferences();
  const { busy, error, run } = useAction();

  const exportData = () =>
    run(async () => {
      const account = user ? await getAccountExport() : {};
      downloadJSON("playaxis-data.json", {
        exported_at: new Date().toISOString(),
        profile: user,
        preferences,
        saved_events: saved,
        ...account,
        saved_places: savedPlaces,
        followed_teams: followedTeams,
      });
      onFeedback("Your export is ready.");
    });

  return (
    <section className="panel panel-pad">
      <h2>Your data</h2>
      <SettingsRow
        title="Take a copy with you"
        note={
          <>
            Download your preferences, saved events, places and teams
            {user &&
              ", plus your activities, goals, groups and community contributions"}{" "}
            as JSON.
          </>
        }
      >
        <button
          className="button secondary"
          disabled={busy}
          onClick={exportData}
        >
          {busy ? "Preparing…" : "Export data"}
        </button>
      </SettingsRow>
      <ActionError message={error} />
      <p className="source-note">
        For account help or a deletion request,{" "}
        <Link className="text-link" to="/contact">
          contact PlayAxis
        </Link>
        .
      </p>
    </section>
  );
}

export default function SettingsPage() {
  const [feedback, setFeedback] = useState("");
  return (
    <>
      <PageHeader eyebrow="Make yourself at home" title="Settings" />
      <div className="page-stack settings">
        <PreferenceSettings />
        <LocationSettings onFeedback={setFeedback} />
        <DataSettings onFeedback={setFeedback} />
        {feedback && (
          <p className="notice" role="status">
            {feedback}
          </p>
        )}
      </div>
    </>
  );
}
