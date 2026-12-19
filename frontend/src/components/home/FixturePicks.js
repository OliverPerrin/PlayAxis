import { Link } from "react-router-dom";
import { getEventHighlights, getProfile } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import useResource from "../../hooks/useResource";
import EventCard from "../events/EventCard";
import { EmptyState, ResourceState, SectionTitle } from "../ui";

/** The next fixture from each league, with favourite sports first. */
function pickFixtures(events, interests) {
  const isFavourite = ({ sport = "" }) =>
    interests.some((interest) => sport?.toLowerCase().includes(interest));
  const ranked = [
    ...events.filter(isFavourite),
    ...events.filter((event) => !isFavourite(event)),
  ];
  const leagues = new Map();
  for (const event of ranked)
    if (!leagues.has(event.league)) leagues.set(event.league, event);
  return [...leagues.values()].slice(0, 3);
}

export default function FixturePicks() {
  const { user } = useAuth();
  const resource = useResource("home-events", getEventHighlights);
  const profile = useResource(user ? `interests:${user.id}` : null, getProfile);
  const interests = (profile.data?.interests || []).map(({ name }) =>
    name.toLowerCase(),
  );
  const fixtures = pickFixtures(resource.data?.events || [], interests);
  return (
    <section className="panel panel-pad">
      <SectionTitle
        title={interests.length ? "For your interests" : "Next fixtures"}
      >
        <Link className="text-link" to="/events">
          Full calendar
        </Link>
      </SectionTitle>
      <ResourceState resource={resource}>
        {fixtures.length ? (
          fixtures.map((event) => <EventCard key={event.id} event={event} />)
        ) : (
          <EmptyState title="The next fixture is on its way.">
            Try the match centre for recent results.
          </EmptyState>
        )}
      </ResourceState>
      {interests.length > 0 && (
        <p className="source-note">
          Your selected interests are used to order these picks.
        </p>
      )}
    </section>
  );
}
