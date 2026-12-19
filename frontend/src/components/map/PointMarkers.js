import { useMemo, useState } from "react";
import { divIcon } from "leaflet";
import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import { toLatLng } from "../../utils/places";
import { safeURL } from "../../utils/links";
import { ExternalLink } from "../ui";

const CLUSTER_SIZE = 52; // Pixels
const SINGLE_POINTS_FROM_ZOOM = 17;

/** Groups points that would overlap at this zoom level. */
function cluster(points, map, zoom) {
  const groups = new Map();
  for (const point of points) {
    const { x, y } = map.project(toLatLng(point), zoom);
    const key =
      zoom >= SINGLE_POINTS_FROM_ZOOM
        ? point.id
        : `${Math.floor(x / CLUSTER_SIZE)}:${Math.floor(y / CLUSTER_SIZE)}`;
    groups.set(key, [...(groups.get(key) || []), point]);
  }
  return [...groups.values()];
}

function middleOf(points) {
  const positions = points.map(toLatLng);
  return [0, 1].map(
    (axis) =>
      positions.reduce((total, position) => total + position[axis], 0) /
      positions.length,
  );
}

function ClusterMarker({ points, zoom }) {
  const map = useMap();
  const label = `${points.length} places`;
  return (
    <Marker
      position={middleOf(points)}
      icon={divIcon({
        className: "map-cluster",
        html: String(points.length),
        iconSize: [38, 38],
      })}
      title={`${label}. Zoom to explore.`}
      alt={label}
      eventHandlers={{
        click: () =>
          map.fitBounds(points.map(toLatLng), {
            padding: [40, 40],
            maxZoom: Math.min(18, zoom + 3),
          }),
      }}
    >
      <Popup>
        <h3>{label}</h3>
      </Popup>
    </Marker>
  );
}

function PointMarker({ point, isSelected, onSelect }) {
  const url = safeURL(point.url);
  return (
    <Marker
      position={toLatLng(point)}
      icon={divIcon({
        className: "map-cluster",
        html: '<span aria-hidden="true">•</span>',
        iconSize: isSelected ? [30, 30] : [23, 23],
      })}
      title={point.name}
      alt={point.name}
      eventHandlers={{ click: () => onSelect?.(point) }}
    >
      <Popup>
        <h3>{point.name}</h3>
        <p>{point.kind || point.sport || point.venue}</p>
        {point.opening_hours && <p>Hours: {point.opening_hours}</p>}
        {point.fee && <p>Entry fee: {point.fee}</p>}
        {url && <ExternalLink href={url}>View place details</ExternalLink>}
      </Popup>
    </Marker>
  );
}

export default function PointMarkers({ points, selectedId, onSelect }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const groups = useMemo(() => cluster(points, map, zoom), [points, map, zoom]);

  return groups.map((group) => {
    const [first] = group;
    return group.length > 1 ? (
      <ClusterMarker key={`${first.id}:${zoom}`} points={group} zoom={zoom} />
    ) : (
      <PointMarker
        key={first.id}
        point={first}
        isSelected={first.id === selectedId}
        onSelect={onSelect}
      />
    );
  });
}
