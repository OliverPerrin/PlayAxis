import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MapPinIcon } from "@heroicons/react/24/outline";
import LocationSearch from "../components/LocationSearch";
import MapFilters from "../components/map/MapFilters";
import MapNotes from "../components/map/MapNotes";
import MapResults from "../components/map/MapResults";
import PointMap from "../components/map/PointMap";
import SelectedPoint from "../components/map/SelectedPoint";
import { PageHeader, SegmentedControl } from "../components/ui";
import { usePreferences } from "../contexts/PreferencesContext";
import useDeviceLocation from "../hooks/useDeviceLocation";
import useMapResults from "../hooks/useMapResults";

const LAYERS = [
  ["places", "Places to play"],
  ["events", "Events on the map"],
];

/** Wraps a map centre back onto the globe after someone pans around it. */
const toArea = ({ lat, lng }) => ({
  name: "this area",
  latitude: Math.max(-85, Math.min(85, lat)),
  longitude: ((((lng + 180) % 360) + 360) % 360) - 180,
});

export default function MapPage() {
  const { preferences, update } = usePreferences();
  const [params, setParams] = useSearchParams();
  const layer = params.get("layer") || "places";
  const [type, setType] = useState(params.get("type") || "");
  const [radius, setRadius] = useState(1500);
  const [area, setArea] = useState(preferences.location);
  const [viewport, setViewport] = useState(null);
  const [selected, setSelected] = useState(null);
  const [fitKey, setFitKey] = useState(0);
  const device = useDeviceLocation();
  const { center, points, resource } = useMapResults({
    layer,
    location: area,
    radius,
    type,
  });

  // A selection belongs to one set of results.
  useEffect(() => setSelected(null), [layer, type, radius, area]);
  useEffect(() => setArea(preferences.location), [preferences.location]);

  const selectCity = (location) => {
    update({ location });
    device.clearError();
  };

  return (
    <>
      <PageHeader
        eyebrow="01 / PLAY"
        title="Find your place."
        description="Courts, tracks, pools, parks and the events happening around them."
      >
        <button
          className="button secondary"
          disabled={device.locating}
          onClick={() => device.locate(selectCity)}
        >
          <MapPinIcon />
          {device.locating ? "Locating…" : "Use my location"}
        </button>
      </PageHeader>
      <div className="section-title">
        <SegmentedControl
          options={LAYERS}
          value={layer}
          onChange={(next) => {
            setParams({ layer: next });
            setType("");
          }}
        />
        <Link className="text-link" to="/saved?tab=places">
          Saved places
        </Link>
      </div>
      <div className="two-columns space-below">
        <LocationSearch onSelect={selectCity} />
        <MapFilters
          layer={layer}
          type={type}
          onTypeChange={setType}
          radius={radius}
          onRadiusChange={setRadius}
        />
      </div>
      {device.error && (
        <p role="alert" className="notice">
          {device.error}
        </p>
      )}
      {resource.data?.warning && (
        <p className="notice">{resource.data.warning}</p>
      )}
      <div className="map-layout">
        <MapResults
          layer={layer}
          areaName={area.name}
          points={points}
          resource={resource}
          selected={selected}
          onSelect={setSelected}
        />
        <div className="map-canvas">
          <PointMap
            center={center}
            points={points}
            selected={selected}
            fitKey={fitKey}
            onSelect={setSelected}
            onMove={setViewport}
          />
          <div className="map-controls">
            <button
              className="button secondary"
              disabled={resource.loading}
              onClick={() =>
                viewport ? setArea(toArea(viewport)) : resource.reload()
              }
            >
              Search this area
            </button>
            {points.length > 0 && (
              <button
                className="button secondary"
                onClick={() => setFitKey((key) => key + 1)}
              >
                Fit all results
              </button>
            )}
          </div>
          {selected && (
            <SelectedPoint layer={layer} point={selected} area={area} />
          )}
        </div>
      </div>
      <MapNotes layer={layer} data={resource.data} />
    </>
  );
}
