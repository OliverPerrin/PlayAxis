import { formatDate } from "../../utils/dates";
import { EmptyState, ErrorState, Loading } from "../ui";

function describe(point, layer) {
  const kind = point.sport || point.kind;
  if (layer === "places") return kind;
  const date = point.start
    ? formatDate(point.start)
    : point.date_text || "Date TBC";
  return `${kind} · ${date}`;
}

function ResultList({ layer, points, resource, selected, onSelect }) {
  if (resource.loading && !points.length)
    return <Loading text="Finding results" />;
  if (resource.error)
    return <ErrorState message={resource.error} retry={resource.reload} />;
  if (!points.length)
    return (
      <EmptyState title="Try another area or type.">
        Change the search radius, clear the filter, or find a nearby city.
      </EmptyState>
    );
  return points.map((point) => {
    const isSelected = point.id === selected?.id;
    return (
      <button
        key={point.id}
        className={`map-result ${isSelected ? "selected" : ""}`}
        aria-pressed={isSelected}
        onClick={() => onSelect(point)}
      >
        <h3>{point.name}</h3>
        <p>{describe(point, layer)}</p>
        {point.address && <p>{point.address}</p>}
      </button>
    );
  });
}

export default function MapResults({ areaName, ...props }) {
  const { layer, points, resource } = props;
  return (
    <aside className="map-results" aria-label="Results in this area">
      <p className="map-result-count">
        {resource.loading
          ? "Searching this area"
          : `${points.length} mapped ${layer}`}{" "}
        · {areaName}
      </p>
      <ResultList {...props} />
    </aside>
  );
}
