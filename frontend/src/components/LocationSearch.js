import { useState } from "react";
import { searchLocations } from "../api";
import useAction from "../hooks/useAction";
import { SearchField } from "./ui";

function CityResults({ cities, onSelect }) {
  if (!cities.length)
    return (
      <p className="field-help">
        No matching cities. Try a nearby town or include the country.
      </p>
    );
  return (
    <ul className="city-results">
      {cities.map((city) => (
        <li key={city.id}>
          <button type="button" onClick={() => onSelect(city)}>
            {city.name}
            <span>
              {[city.admin1, city.country].filter(Boolean).join(", ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Finds a city and passes it to `onSelect`. Set `embedded` inside another
 * form: forms cannot be nested, so it then handles Enter and its own button.
 */
export default function LocationSearch({ onSelect, embedded = false }) {
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState(null);
  const { busy, error, run } = useAction();

  function search(event) {
    event.preventDefault();
    run(async () => {
      const name = query.trim();
      if (name.length < 2) throw new Error("Enter at least two letters.");
      setCities(null);
      setCities((await searchLocations(name)).locations);
    });
  }

  function select({ name, country, latitude, longitude, timezone }) {
    onSelect({ name, country, latitude, longitude, timezone });
    setCities(null);
    setQuery("");
  }

  const Container = embedded ? "div" : "form";
  return (
    <div>
      <Container
        className="toolbar flush"
        onSubmit={embedded ? undefined : search}
      >
        <SearchField
          label="Search for a city"
          placeholder="Search a city or town"
          value={query}
          onChange={setQuery}
          minLength={embedded ? undefined : 2}
          required={!embedded}
          onKeyDown={(event) => {
            if (embedded && event.key === "Enter") search(event);
          }}
        />
        <button
          type={embedded ? "button" : "submit"}
          className="button secondary"
          disabled={busy}
          onClick={embedded ? search : undefined}
        >
          {busy ? "Searching…" : "Find city"}
        </button>
      </Container>
      {error && (
        <p role="alert" className="field-help danger">
          {error}
        </p>
      )}
      {cities && <CityResults cities={cities} onSelect={select} />}
    </div>
  );
}
