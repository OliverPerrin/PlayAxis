import { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getEventById } from "../api";
import EventActions from "../components/events/EventActions";
import EventFacts from "../components/events/EventFacts";
import SessionRsvp from "../components/events/SessionRsvp";
import { sectionFor } from "../components/layout/navigation";
import PointMap from "../components/map/PointMap";
import { PageHeader, RemoteImage, ResourceState } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import useResource from "../hooks/useResource";
import { hasCoordinates, toLatLng } from "../utils/places";

function SessionNotFound() {
  return (
    <section className="panel empty-state">
      <h1>This session isn’t available.</h1>
      <p>It may have been removed by its organiser.</p>
      <Link className="button primary" to="/local">
        Find another session
      </Link>
    </section>
  );
}

function Location({ event }) {
  const center = useMemo(() => toLatLng(event), [event]);
  const points = useMemo(() => [event], [event]);
  return (
    <section className="panel map-panel">
      <PointMap center={center} points={points} selected={event} />
    </section>
  );
}

function EventDetails({ event, resource }) {
  const description =
    event.description ||
    `${event.name} is part of ${event.league || "the sporting calendar"}. Visit the event source for the latest schedule, venue information and admission details.`;
  return (
    <div className="detail-layout">
      <div className="page-stack">
        {(resource.error || resource.data?.stale) && (
          <div className="notice">
            <p>
              Showing previously loaded event details. Live updates are
              unavailable. Check the event source before making plans.
            </p>
            <button className="text-button" onClick={resource.reload}>
              Retry
            </button>
          </div>
        )}
        <RemoteImage
          className="detail-visual panel"
          src={event.image}
          alt={event.name}
          loading="eager"
        />
        <section className="panel panel-pad">
          <h2>About this event</h2>
          <p className="long-text muted">{description}</p>
          <p className="source-note">
            Source: {event.source || "Public sports feed"}. Times are shown in
            your local timezone. Event schedules can change.
          </p>
        </section>
        {hasCoordinates(event) && <Location event={event} />}
      </div>
      <aside className="panel align-start">
        <div className="detail-facts">
          <EventFacts event={event} />
          {event.session_id && (
            <SessionRsvp session={event} resource={resource} />
          )}
          <EventActions event={event} />
        </div>
      </aside>
    </div>
  );
}

export default function EventDetailPage() {
  const { id } = useParams();
  const { pathname, state } = useLocation();
  const { user } = useAuth();
  const { saved } = usePreferences();
  const resource = useResource(`detail:${id}:${user?.id}`, () =>
    getEventById(id),
  );
  // Show what the previous page already knew while the latest details load.
  const known = [state?.event, ...saved].find((event) => event?.id === id);
  const event = resource.data || known;

  if (resource.errorStatus === 404 && id.startsWith("local-"))
    return <SessionNotFound />;
  if (!event)
    return (
      <>
        <PageHeader title="Event details" />
        <ResourceState resource={resource} />
        <Link className="button secondary" to="/events">
          Browse events
        </Link>
      </>
    );
  const isLocal = sectionFor(pathname).id === "play";
  return (
    <>
      <Link className="text-link back-link" to={isLocal ? "/local" : "/events"}>
        All events
      </Link>
      <PageHeader eyebrow={event.league || event.sport} title={event.name} />
      <EventDetails event={event} resource={resource} />
    </>
  );
}
