import { Link } from "react-router-dom";
import { getSessions } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { cityName } from "../../utils/places";
import SessionCard from "../events/SessionCard";
import { ResourceState, SectionTitle } from "../ui";

export default function NearbySessions() {
  const { location } = usePreferences().preferences;
  const resource = useResource(`home-sessions:${location.name}`, () =>
    getSessions({ city: cityName(location) }),
  );
  const sessions = resource.data?.events || [];
  return (
    <section className="panel panel-pad">
      <SectionTitle title={`Around ${location.name}`}>
        <Link className="text-link" to="/local">
          Find local events
        </Link>
      </SectionTitle>
      <ResourceState resource={resource}>
        {sessions.length ? (
          <div className="session-grid">
            {sessions.slice(0, 2).map((event) => (
              <SessionCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <>
            <p className="muted">
              No community sessions nearby yet. Make the first plan.
            </p>
            <div className="mini-feature-links">
              <Link to="/local">Find events</Link>
              <Link to="/map">Explore nearby places</Link>
              <Link to="/sessions/new">Organise a session</Link>
            </div>
          </>
        )}
      </ResourceState>
    </section>
  );
}
