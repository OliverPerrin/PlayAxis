import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { createSession, getClub } from "../api";
import MeetingPointPicker from "../components/map/MeetingPointPicker";
import { ActionError, AuthGate, PageHeader } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { toInputValue } from "../utils/dates";
import { cityName } from "../utils/places";
import { ACTIVITIES } from "../utils/sports";

function ClubNote({ id, resource }) {
  const club = resource.data;
  return (
    <>
      <p className="source-note">
        For {club?.name || "your selected club"}.{" "}
        {!club?.joined && (
          <Link className="text-link" to={`/clubs/${id}`}>
            Join the group before organising.
          </Link>
        )}
      </p>
      <ActionError message={resource.error} />
    </>
  );
}

function HostingAdvice() {
  return (
    <aside className="form-explainer">
      <p className="eyebrow">A SMALL INVITATION</p>
      <h2>You don’t have to be an expert.</h2>
      <p>
        A clear meeting place, a realistic pace and a friendly description are a
        good start.
      </p>
      <p>
        People can RSVP on your session page. You can cancel a session from that
        page if plans change.
      </p>
      <p>
        Check the venue’s access and booking requirements before organising.
      </p>
    </aside>
  );
}

function SessionForm() {
  const { user } = useAuth();
  const { location } = usePreferences().preferences;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Set when someone arrives from a place on the map.
  const place = useLocation().state?.place;

  const clubId = params.get("club");
  const club = useResource(clubId && `host-club:${clubId}:${user.id}`, () =>
    getClub(clubId),
  );
  const requested = params.get("activity");
  const activity = ACTIVITIES.includes(requested) ? requested : "running";

  const [city, setCity] = useState(
    place ? place.city || "" : cityName(location),
  );
  const [point, setPoint] = useState(
    place && { latitude: place.latitude, longitude: place.longitude },
  );
  const [showMap, setShowMap] = useState(!!place);
  const { busy, error, run } = useAction();

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const session = await createSession({
        title: form.get("title").trim(),
        sport: form.get("sport"),
        description: form.get("description").trim(),
        city: city.trim(),
        venue: form.get("venue").trim(),
        starts_at: new Date(form.get("start")).toISOString(),
        club_id: clubId ? Number(clubId) : null,
        latitude: point?.latitude ?? null,
        longitude: point?.longitude ?? null,
      });
      navigate(`/events/${session.id}`, { state: { event: session } });
    });
  }

  return (
    <div className="detail-layout">
      <form className="panel panel-pad" onSubmit={submit}>
        <h2>Put a good plan out there.</h2>
        {clubId && <ClubNote id={clubId} resource={club} />}
        <div className="form-grid space-above">
          <label className="full">
            Session name
            <input
              name="title"
              placeholder="A relaxed Sunday morning run"
              minLength={3}
              maxLength={160}
              required
            />
          </label>
          <label>
            Activity
            <select name="sport" defaultValue={activity}>
              {ACTIVITIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Date and time
            <input
              type="datetime-local"
              name="start"
              min={toInputValue()}
              required
            />
          </label>
          <label>
            City or town
            <input
              value={city}
              onChange={(event) => setCity(event.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label>
            Meeting place
            <input
              name="venue"
              defaultValue={place?.name}
              placeholder="The park’s north entrance"
              minLength={2}
              maxLength={180}
              required
            />
          </label>
          <label className="full">
            What should people know?
            <textarea
              name="description"
              rows={4}
              minLength={10}
              maxLength={3000}
              placeholder="The pace, distance, who it suits, and anything to bring."
              required
            />
          </label>
        </div>
        <button
          type="button"
          className="text-button space-above"
          onClick={() => setShowMap((current) => !current)}
        >
          {showMap ? "Hide location picker" : "Add a meeting point on the map"}
        </button>
        {showMap && (
          <MeetingPointPicker
            point={point}
            onChange={setPoint}
            initialCenter={location}
            onCitySelect={({ name }) => setCity(name)}
          />
        )}
        <ActionError message={error} />
        <div className="form-actions">
          <button
            className="button primary"
            disabled={busy || (clubId && !club.data?.joined)}
          >
            {busy ? "Publishing session…" : "Publish session"}
          </button>
          <Link to="/local" className="button secondary">
            Cancel
          </Link>
        </div>
        <p className="source-note">
          The session, meeting point and your display name will be public.
          Choose a public venue and avoid sharing personal contact details.
        </p>
      </form>
      <HostingAdvice />
    </div>
  );
}

export default function CreateSessionPage() {
  return (
    <>
      <PageHeader
        eyebrow="01 / PLAY"
        title="Make the first move."
        description="A run, a ride, a game or a good excuse to get outside together."
      />
      <AuthGate title="Bring people together.">
        <SessionForm />
      </AuthGate>
    </>
  );
}
