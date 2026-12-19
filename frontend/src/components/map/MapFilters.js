const EVENT_TYPES = [
  ["music", "Music"],
  ["arts", "Arts & theatre"],
  ["gaming", "Gaming"],
  ["chess", "Chess"],
];
const PLACE_TYPES = [
  ["tennis", "Tennis"],
  ["football", "Football"],
  ["basketball", "Basketball"],
  ["swimming", "Swimming"],
  ["fitness", "Gyms"],
  ["park", "Parks"],
  ["track", "Tracks"],
];
const RADII = [
  [700, "700 m"],
  [1500, "1.5 km"],
  [3000, "3 km"],
  [5000, "5 km"],
];

export default function MapFilters({
  layer,
  type,
  onTypeChange,
  radius,
  onRadiusChange,
}) {
  const types =
    layer === "events" ? [...EVENT_TYPES, ...PLACE_TYPES] : PLACE_TYPES;
  return (
    <div className="toolbar map-filters">
      <select
        aria-label="Filter map results"
        value={type}
        onChange={(event) => onTypeChange(event.target.value)}
      >
        <option value="">All types</option>
        {types.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {layer === "places" && (
        <select
          aria-label="Search radius"
          value={radius}
          onChange={(event) => onRadiusChange(Number(event.target.value))}
        >
          {RADII.map(([metres, label]) => (
            <option key={metres} value={metres}>
              Within {label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
