import { Link } from "react-router-dom";

function PlacesNote({ data }) {
  return (
    <>
      {data?.stale &&
        `Live place search is unavailable. Showing saved places from ${new Date(data.updated_at).toLocaleString()}. `}
      {data?.limited &&
        "Showing the first 100 mapped places. Narrow the area to refine the results. "}
      Place information from OpenStreetMap contributors. Check opening hours,
      entry fees and access before going.
    </>
  );
}

function EventsNote({ data }) {
  return (
    <>
      {data?.limited &&
        "The organiser source returns up to 100 events. Choose a category, or use Local events to filter dates. "}
      {data?.unmapped > 0 &&
        `${data.unmapped} listings have no precise coordinates and are available in Local events. `}
      {data?.hasOrganisers && (
        <>
          <Link className="text-link" to="/local">
            Browse organiser websites in Local events.
          </Link>{" "}
        </>
      )}
      Only provided coordinates are plotted. Community meeting points are chosen
      by organisers. Organiser listings cover up to 30 km from the searched
      point.
    </>
  );
}

/** What the map does and does not cover, and who the data comes from. */
export default function MapNotes({ layer, data }) {
  const Note = layer === "places" ? PlacesNote : EventsNote;
  return (
    <p className="source-note">
      <Note data={data} /> City search by Open-Meteo and GeoNames.
    </p>
  );
}
