import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { directionsURL } from "../../utils/links";
import { cityName } from "../../utils/places";
import { ExternalLink } from "../ui";

function PlaceActions({ place }) {
  const { savedPlaces, togglePlace } = usePreferences();
  const isSaved = savedPlaces.some((item) => item.id === place.id);
  return (
    <>
      <button
        className="text-button"
        aria-pressed={isSaved}
        onClick={() => togglePlace(place)}
      >
        {isSaved ? "Unsave place" : "Save place"}
      </button>
      <Link to="/sessions/new" state={{ place }}>
        Plan a session here
      </Link>
    </>
  );
}

/** The chosen pin, and what to do with it. */
export default function SelectedPoint({ layer, point, area }) {
  return (
    <div className="map-status">
      <strong>{point.name}</strong>
      <p className="small muted">
        {point.sport || point.kind}
        {point.opening_hours ? ` · ${point.opening_hours}` : ""}
      </p>
      <div className="mini-feature-links">
        {layer === "places" ? (
          <PlaceActions
            place={{ ...point, city: point.city || cityName(area) }}
          />
        ) : (
          <Link to={`/events/${point.id}`} state={{ event: point }}>
            View event
          </Link>
        )}
        <ExternalLink href={directionsURL(point.latitude, point.longitude)}>
          Directions
        </ExternalLink>
      </div>
    </div>
  );
}
