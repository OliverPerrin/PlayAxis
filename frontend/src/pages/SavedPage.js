import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getSessions } from "../api";
import EventCalendar from "../components/events/EventCalendar";
import EventCard from "../components/events/EventCard";
import SessionCard from "../components/events/SessionCard";
import {
  EmptyPanel,
  ExternalLink,
  PageHeader,
  ResourceState,
  SegmentedControl,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import useResource from "../hooks/useResource";
import { safeURL, signInPath } from "../utils/links";

function SavedEvents() {
  const { saved } = usePreferences();
  const [showCalendar, setShowCalendar] = useState(false);
  if (!saved.length)
    return (
      <EmptyPanel
        title="Save something to look forward to."
        action={
          <Link className="button primary" to="/local">
            Find an event
          </Link>
        }
      >
        Use the bookmark on an event to keep it here.
      </EmptyPanel>
    );
  return (
    <>
      <div className="section-title">
        <p className="small muted">Saved on this device</p>
        <button
          className="text-button"
          onClick={() => setShowCalendar((current) => !current)}
        >
          {showCalendar ? "Show list" : "Show calendar"}
        </button>
      </div>
      {showCalendar ? (
        <EventCalendar events={saved.filter((event) => event.start)} />
      ) : (
        <section className="panel panel-pad">
          {saved.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </section>
      )}
    </>
  );
}

function PlaceCard({ place, onUnsave }) {
  return (
    <article className="panel club-card">
      <p className="eyebrow">{place.kind || "Place to play"}</p>
      <h2>{place.name}</h2>
      <p>{place.sport || place.address}</p>
      <div className="club-actions">
        <Link className="text-link" to="/sessions/new" state={{ place }}>
          Plan a session here
        </Link>
        <button className="text-button" onClick={onUnsave}>
          Unsave
        </button>
      </div>
      <ExternalLink href={safeURL(place.url)}>Place details</ExternalLink>
    </article>
  );
}

function SavedPlaces() {
  const { savedPlaces, togglePlace } = usePreferences();
  if (!savedPlaces.length)
    return (
      <EmptyPanel
        title="Keep a few good spots close."
        action={
          <Link className="button primary" to="/map">
            Explore the map
          </Link>
        }
      >
        Save a place from the map to find it again easily.
      </EmptyPanel>
    );
  return (
    <div className="three-columns">
      {savedPlaces.map((place) => (
        <PlaceCard
          key={place.id}
          place={place}
          onUnsave={() => togglePlace(place)}
        />
      ))}
    </div>
  );
}

function JoinedSessions() {
  const { user } = useAuth();
  const resource = useResource(user && `joined:${user.id}`, () =>
    getSessions({ joined: true }),
  );
  const sessions = resource.data?.events || [];
  if (!user)
    return (
      <EmptyPanel
        title="Your next session is waiting."
        action={
          <Link className="button primary" to={signInPath("/saved")}>
            Sign in
          </Link>
        }
      >
        Sign in to see the community sessions you have joined.
      </EmptyPanel>
    );
  return (
    <ResourceState resource={resource}>
      {sessions.length ? (
        <div className="session-grid">
          {sessions.map((event) => (
            <SessionCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <EmptyPanel
          title="Find your next good day."
          action={
            <Link className="button primary" to="/local">
              Browse sessions
            </Link>
          }
        >
          When you join a session, it appears here.
        </EmptyPanel>
      )}
    </ResourceState>
  );
}

const TABS = {
  events: SavedEvents,
  places: SavedPlaces,
  joined: JoinedSessions,
};

export default function SavedPage() {
  const { saved, savedPlaces } = usePreferences();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") in TABS ? params.get("tab") : "events";
  const Tab = TABS[tab];
  return (
    <>
      <PageHeader
        eyebrow="01 / PLAY"
        title="A few good plans."
        description="The events and places you want to come back to, plus the sessions you’ve joined."
      />
      <SegmentedControl
        options={[
          ["events", `Saved events (${saved.length})`],
          ["places", `Saved places (${savedPlaces.length})`],
          ["joined", "Joined sessions"],
        ]}
        value={tab}
        onChange={(next) => setParams({ tab: next })}
      />
      <Tab />
    </>
  );
}
