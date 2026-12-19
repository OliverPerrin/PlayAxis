import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getEvents } from "../api";
import EventCalendar from "../components/events/EventCalendar";
import EventCard from "../components/events/EventCard";
import LeagueSelect from "../components/LeagueSelect";
import {
  EmptyPanel,
  PageHeader,
  ResourceState,
  SearchField,
  SegmentedControl,
} from "../components/ui";
import { usePreferences } from "../contexts/PreferencesContext";
import useResource from "../hooks/useResource";
import { LEAGUES } from "../utils/sports";

const PAGE_SIZE = 30;
const VIEWS = [
  ["list", "List view"],
  ["calendar", "Calendar"],
];

/** Applies the same filters to saved events as the API does to fixtures. */
function filterSaved(events, query, sport) {
  const league = LEAGUES.find(({ key }) => key === sport)?.name;
  return events.filter(
    (event) =>
      `${event.name} ${event.venue} ${event.league}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!league || event.league === league),
  );
}

function EventList({ events, label }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  return (
    <section className="panel panel-pad">
      <div className="section-title">
        <p className="mini-heading">
          {events.length} {label}
        </p>
        <span className="small muted">Your local time</span>
      </div>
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
          Show more events ({events.length - visible} remaining)
        </button>
      )}
    </section>
  );
}

function SavedEvents({ view, query, sport }) {
  const { saved } = usePreferences();
  const events = filterSaved(saved, query, sport);
  return (
    <>
      <p className="source-note space-below">
        Saved on this device. Open an event for its latest source information.
      </p>
      {!events.length ? (
        <EmptyPanel title="Your calendar, your favourites">
          Use the bookmark on an event to save it here.
        </EmptyPanel>
      ) : view === "calendar" ? (
        <EventCalendar events={events} />
      ) : (
        <EventList events={events} label="saved events" />
      )}
    </>
  );
}

function UpcomingFixtures({ view, query, sport, resource }) {
  const { events = [], sources, unavailable = [] } = resource.data || {};
  return (
    <>
      {unavailable.length > 0 && (
        <div className="notice">
          <p>
            Some feeds are unavailable: {unavailable.join(", ")}. Other results
            are shown below.
          </p>
          <button className="text-button" onClick={resource.reload}>
            Retry
          </button>
        </div>
      )}
      <ResourceState resource={resource}>
        {!events.length ? (
          <EmptyPanel title="No matching upcoming events">
            Try a team name, another league, or clear your search. Free feeds do
            not cover every sport or city.
          </EmptyPanel>
        ) : view === "calendar" ? (
          <EventCalendar events={events} />
        ) : (
          <EventList
            key={`${query}:${sport}`}
            events={events}
            label="upcoming fixtures"
          />
        )}
      </ResourceState>
      {sources && (
        <p className="source-note">
          {sources
            .map(({ name, coverage }) => `${name}: ${coverage}`)
            .join(". ")}
          .
        </p>
      )}
    </>
  );
}

export default function EventsPage() {
  const { saved } = usePreferences();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const sport = params.get("sport") || "";
  const [text, setText] = useState(query);
  const [view, setView] = useState("list");
  const [onlySaved, setOnlySaved] = useState(false);
  const resource = useResource(
    onlySaved ? null : `events:${query}:${sport}`,
    () => getEvents({ query, sport }),
  );

  useEffect(() => setText(query), [query]);

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  function search(event) {
    event.preventDefault();
    if (query === text.trim()) resource.reload();
    else setFilter("q", text.trim());
  }

  const filters = { view, query, sport };
  return (
    <>
      <PageHeader eyebrow="Be part of it" title="The sporting calendar" />
      <form className="toolbar" onSubmit={search}>
        <SearchField
          label="Search events"
          placeholder="Search teams, venues or cities"
          value={text}
          onChange={setText}
        />
        <LeagueSelect
          label="Filter by league"
          value={sport}
          onChange={(league) => setFilter("sport", league)}
          emptyOption={<option value="">All available leagues</option>}
        />
        <button className="button primary">Search events</button>
      </form>
      <div className="section-title">
        <SegmentedControl options={VIEWS} value={view} onChange={setView} />
        <label className="check-label small">
          <input
            type="checkbox"
            checked={onlySaved}
            onChange={(event) => setOnlySaved(event.target.checked)}
          />
          Saved ({saved.length})
        </label>
      </div>
      {onlySaved ? (
        <SavedEvents {...filters} />
      ) : (
        <UpcomingFixtures {...filters} resource={resource} />
      )}
    </>
  );
}
