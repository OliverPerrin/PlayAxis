import { useMemo } from "react";
import { getPlaces, getSessions, searchLocalEvents } from "../api";
import {
  cityName,
  hasCoordinates,
  kilometresBetween,
  toLatLng,
} from "../utils/places";
import useResource from "./useResource";

const EVENT_RADIUS_KM = 30;

/** Sports places around a point, from OpenStreetMap. */
function usePlaces(center, radius, enabled) {
  const key = enabled ? `places:${center}:${radius}` : null;
  return useResource(key, () => getPlaces(...center, radius));
}

/**
 * Community sessions and organiser events around a point, as one resource.
 * Each source is shown as it arrives, so a slow feed cannot hide the other.
 */
function useNearbyEvents(location, center, type, enabled) {
  const city = cityName(location);
  const sessions = useResource(
    enabled ? `map-sessions:${city}:${type}` : null,
    () => getSessions({ city, sport: type }),
  );
  const listings = useResource(
    enabled ? `map-events:${center}:${location.name}:${type}` : null,
    () => searchLocalEvents(location, type || "all"),
  );
  const failed = !!(sessions.error || listings.error);

  const data = useMemo(() => {
    const sources = [sessions.data, listings.data].filter(Boolean);
    if (!sources.length) return null;
    const events = sources.flatMap((source) => source.events || []);
    const mapped = events.filter(hasCoordinates);
    return {
      points: mapped.filter(
        (event) =>
          kilometresBetween(center, toLatLng(event)) <= EVENT_RADIUS_KM,
      ),
      unmapped: events.length - mapped.length,
      limited: sources.some(
        (source) => source.total > (source.events?.length || 0),
      ),
      hasOrganisers: sources.some((source) => source.organisers?.length),
      warning: failed
        ? "Some event sources are unavailable. Available events are shown."
        : null,
    };
  }, [sessions.data, listings.data, failed, center]);

  const loading = sessions.loading || listings.loading;
  return {
    data,
    loading,
    error:
      loading || data
        ? null
        : "Event listings are temporarily unavailable. Please retry.",
    reload: () => {
      sessions.reload();
      listings.reload();
    },
  };
}

const matchesType = (place, type) =>
  `${place.sport || ""} ${place.kind || ""}`
    .toLowerCase()
    .replace(/soccer/g, "football")
    .replace(/_/g, " ")
    .includes(type);

/** What the map shows for the chosen layer, area and type. */
export default function useMapResults({ layer, location, radius, type }) {
  const showsPlaces = layer === "places";
  const center = useMemo(
    () => [location.latitude, location.longitude],
    [location],
  );
  const places = usePlaces(center, radius, showsPlaces);
  const events = useNearbyEvents(location, center, type, !showsPlaces);
  const resource = showsPlaces ? places : events;

  const points = useMemo(() => {
    // The API filters events by type; places are filtered here.
    if (!showsPlaces) return events.data?.points || [];
    const all = places.data?.places || [];
    return type ? all.filter((place) => matchesType(place, type)) : all;
  }, [showsPlaces, places.data, events.data, type]);

  return { center, points, resource };
}
