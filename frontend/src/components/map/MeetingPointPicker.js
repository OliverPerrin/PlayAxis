import { useMemo, useState } from "react";
import LocationSearch from "../LocationSearch";
import PointMap from "./PointMap";

/** Pick one point on a map. Searching for a city only moves the map. */
export default function MeetingPointPicker({
  point,
  onChange,
  initialCenter,
  onCitySelect,
}) {
  const [area, setArea] = useState(point || initialCenter);
  const center = useMemo(() => [area.latitude, area.longitude], [area]);
  const points = useMemo(
    () =>
      point ? [{ ...point, id: "meeting-point", name: "Meeting point" }] : [],
    [point],
  );
  return (
    <section className="space-above">
      <LocationSearch
        embedded
        onSelect={(city) => {
          setArea(city);
          onChange(null);
          onCitySelect(city);
        }}
      />
      <p className="source-note space-below">
        Click the exact meeting point on the map. A searched city alone does not
        set the meeting point.
      </p>
      <div className="panel map-panel">
        <PointMap center={center} points={points} onPointPick={onChange} />
      </div>
      {point && (
        <div className="form-actions">
          <p className="small">Meeting point added.</p>
          <button
            type="button"
            className="text-button"
            onClick={() => onChange(null)}
          >
            Remove pin
          </button>
        </div>
      )}
    </section>
  );
}
