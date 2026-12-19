import { useState } from "react";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ACTIVITIES } from "../../utils/sports";
import LocationSearch from "../LocationSearch";

export const ANY_DATES = { period: "any", date_from: "", date_to: "" };

function DateFields({ value, onChange }) {
  return (
    <div className="local-date-inputs">
      <label>
        From
        <input
          type="date"
          value={value.date_from}
          onChange={(event) =>
            onChange({ ...value, date_from: event.target.value })
          }
        />
      </label>
      <label>
        To
        <input
          type="date"
          min={value.date_from}
          value={value.date_to}
          onChange={(event) =>
            onChange({ ...value, date_to: event.target.value })
          }
        />
      </label>
    </div>
  );
}

/** Where, what and when. `children` is the button that starts the search. */
export default function LocalFilters({
  sport,
  onSportChange,
  when,
  onWhenChange,
  children,
}) {
  const { preferences, update } = usePreferences();
  const [showLocation, setShowLocation] = useState(false);
  return (
    <>
      <div className="local-search-controls">
        <button
          className="button secondary"
          aria-expanded={showLocation}
          onClick={() => setShowLocation((current) => !current)}
        >
          {preferences.location.name} · Change
        </button>
        <label>
          What
          <select
            aria-label="Activity type"
            value={sport}
            onChange={(event) => onSportChange(event.target.value)}
          >
            <option value="">All events & activities</option>
            <option value="sports">All sport</option>
            <option value="music">Music & concerts</option>
            <option value="arts">Arts & theatre</option>
            {ACTIVITIES.map((activity) => (
              <option key={activity}>{activity}</option>
            ))}
          </select>
        </label>
        <label>
          When
          <select
            value={when.period}
            onChange={(event) =>
              onWhenChange({ ...when, period: event.target.value })
            }
          >
            <option value="any">Any upcoming date</option>
            <option value="today">Today</option>
            <option value="weekend">This weekend</option>
            <option value="week">Next 7 days</option>
            <option value="custom">Choose dates</option>
          </select>
        </label>
        {children}
        {when.period === "custom" && (
          <DateFields value={when} onChange={onWhenChange} />
        )}
      </div>
      {showLocation && (
        <section className="panel panel-pad space-below">
          <LocationSearch
            onSelect={(location) => {
              update({ location });
              setShowLocation(false);
            }}
          />
        </section>
      )}
    </>
  );
}
