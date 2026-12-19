import { useState } from "react";
import { safeURL } from "../../utils/links";
import EventCard from "../events/EventCard";
import {
  EmptyState,
  ExternalLink,
  ResourceState,
  SectionTitle,
  SourceNote,
} from "../ui";

const PAGE_SIZE = 12;

function Organisers({ organisers }) {
  return (
    <>
      <div className="section-title">
        <div>
          <h3>Explore local organisers</h3>
          <p>
            Check dates on the organiser’s website. Website results are not
            filtered by date.
          </p>
        </div>
      </div>
      <div className="organiser-list">
        {organisers.map(({ id, domain, name, description, url }) => (
          <article key={id}>
            <span className="small muted">{domain}</span>
            <h3>{name}</h3>
            <p>{description}</p>
            <ExternalLink href={safeURL(url)}>Browse organiser</ExternalLink>
          </article>
        ))}
      </div>
    </>
  );
}

function Results({ events, organisers }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  if (organisers.length && !events.length)
    return <Organisers organisers={organisers} />;
  if (!events.length)
    return (
      <EmptyState title="Nothing matched this search.">
        Try all activities or a nearby city. You can also organise a session of
        your own.
      </EmptyState>
    );
  return (
    <>
      <div className="event-list">
        {events.slice(0, visible).map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
      {events.length > visible && (
        <button
          className="button secondary space-above"
          onClick={() => setVisible((count) => count + PAGE_SIZE)}
        >
          Show more events
        </button>
      )}
    </>
  );
}

/** Ticketed events and organiser websites. `resource` is null until searched. */
export default function LocalListings({ summary, resource }) {
  const { events = [], organisers = [], total } = resource?.data || {};
  return (
    <section className="panel panel-pad space-below">
      <SectionTitle title="Events & experiences" note={summary} />
      {resource ? (
        <ResourceState resource={resource}>
          <Results events={events} organisers={organisers} />
        </ResourceState>
      ) : (
        <p className="source-note">
          Search Ticketmaster events and local organiser websites.
        </p>
      )}
      <SourceNote data={resource?.data} />
      {total > events.length && (
        <p className="source-note">
          {events.length} of {total} matching listings are available here.
          Choose a specific activity to narrow the search.
        </p>
      )}
    </section>
  );
}
