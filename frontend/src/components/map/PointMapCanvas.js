import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { prefersReducedMotion } from "../../utils/browser";
import { hasCoordinates, toLatLng } from "../../utils/places";
import PointMarkers from "./PointMarkers";

const TILE_URL =
  process.env.REACT_APP_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  process.env.REACT_APP_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Moves the Leaflet map when props change, and reports what people do to it. */
function MapController({
  center,
  selected,
  points,
  fitKey,
  onMove,
  onPointPick,
}) {
  const map = useMap();
  const lastFit = useRef(fitKey);

  useEffect(() => {
    map.setView(center, 13, { animate: false });
  }, [map, center]);

  useEffect(() => {
    if (hasCoordinates(selected))
      map.flyTo(toLatLng(selected), Math.max(map.getZoom(), 16), {
        duration: 0.6,
        animate: !prefersReducedMotion(),
      });
  }, [map, selected]);

  useEffect(() => {
    if (lastFit.current === fitKey || !points.length) return;
    lastFit.current = fitKey;
    map.fitBounds(points.map(toLatLng), { padding: [50, 50], maxZoom: 16 });
  }, [map, points, fitKey]);

  useEffect(() => {
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ pan: false }),
    );
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  useMapEvents({
    click: ({ latlng }) =>
      onPointPick?.({ latitude: latlng.lat, longitude: latlng.lng }),
    moveend: () => onMove?.(map.getCenter()),
    zoomend: () => onMove?.(map.getCenter()),
  });
  return null;
}

/**
 * A map of `points`, centred on [latitude, longitude]. Change `fitKey` to zoom
 * out to every point.
 */
export default function PointMapCanvas({
  points,
  center,
  selected,
  fitKey = 0,
  onSelect,
  onMove,
  onPointPick,
}) {
  const drawable = useMemo(() => points.filter(hasCoordinates), [points]);
  return (
    <MapContainer
      className="point-map"
      center={center}
      zoom={13}
      minZoom={3}
      maxZoom={19}
      preferCanvas
      scrollWheelZoom={false}
    >
      <TileLayer
        url={TILE_URL}
        attribution={ATTRIBUTION}
        maxZoom={19}
        detectRetina
      />
      <MapController
        center={center}
        selected={selected}
        points={drawable}
        fitKey={fitKey}
        onMove={onMove}
        onPointPick={onPointPick}
      />
      <PointMarkers
        points={drawable}
        selectedId={selected?.id}
        onSelect={onSelect}
      />
    </MapContainer>
  );
}
