import { useState } from "react";
import { Link } from "react-router-dom";
import { getSessions, searchLocalEvents } from "../api";
import CommunitySessions from "../components/local/CommunitySessions";
import LocalFilters, { ANY_DATES } from "../components/local/LocalFilters";
import LocalListings from "../components/local/LocalListings";
import { PageHeader } from "../components/ui";
import { usePreferences } from "../contexts/PreferencesContext";
import useResource from "../hooks/useResource";
import { browserTimeZone, dateWindow, isWithin } from "../utils/dates";
import { cityName } from "../utils/places";

function readDates({ period, date_from, date_to }, timeZone) {
  if (period !== "custom") return dateWindow(period, timeZone);
  return { ...(date_from && { date_from }), ...(date_to && { date_to }) };
}

export default function LocalEventsPage() {
  const { location } = usePreferences().preferences;
  const [sport, setSport] = useState("");
  const [when, setWhen] = useState(ANY_DATES);
  const [searchedFor, setSearchedFor] = useState(null);

  const timeZone = location.timezone || browserTimeZone();
  const dates = readDates(when, timeZone);
  const isBackwards = dates.date_to < dates.date_from;
  const filters = JSON.stringify([location, sport, dates]);

  const sessions = useResource(`sessions:${filters}`, () =>
    getSessions({ city: cityName(location), sport, ...dates, tz: timeZone }),
  );
  // Listings use paid search quotas, so they wait for the button. Results are
  // put away as soon as the filters no longer match them.
  const hasSearched = searchedFor === filters;
  const listings = useResource(hasSearched ? `listings:${filters}` : null, () =>
    searchLocalEvents(location, sport || "all", dates),
  );
  const nearbySessions = (sessions.data?.events || []).filter((event) =>
    isWithin(dates, event, timeZone),
  );
  const dateRange =
    when.period === "any"
      ? "All upcoming dates"
      : `${dates.date_from || "Now"} to ${dates.date_to || "any date"}`;

  return (
    <>
      <PageHeader eyebrow="01 / PLAY" title="What’s happening nearby?">
        <Link className="button primary" to="/sessions/new">
          Organise a session
        </Link>
      </PageHeader>
      <LocalFilters
        sport={sport}
        onSportChange={setSport}
        when={when}
        onWhenChange={setWhen}
      >
        <button
          className="button primary"
          disabled={listings.loading || isBackwards}
          onClick={() =>
            hasSearched ? listings.reload() : setSearchedFor(filters)
          }
        >
          {listings.loading ? "Finding events…" : "Search local events"}
        </button>
      </LocalFilters>
      {isBackwards && (
        <p className="notice" role="alert">
          Choose an end date on or after the start date.
        </p>
      )}
      <LocalListings
        key={`listings:${filters}`}
        summary={`${location.name} · ${dateRange} · Times shown in your local timezone`}
        resource={hasSearched ? listings : null}
      />
      <CommunitySessions
        key={`sessions:${filters}`}
        sessions={nearbySessions}
        resource={sessions}
      />
    </>
  );
}
