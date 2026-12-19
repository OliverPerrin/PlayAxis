const EARTH_RADIUS_KM = 6371;
// Names the app gives to points that are not a searched-for city.
const UNNAMED = ["Your location", "this area"];

/** The city to search or prefill, or "" when only coordinates are known. */
export const cityName = (location) =>
  UNNAMED.includes(location.name) ? "" : location.name;

const isCoordinate = (value, limit) =>
  value != null &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Math.abs(Number(value)) <= limit;

/** Whether a point can be drawn. Web maps stop at 85 degrees latitude. */
export const hasCoordinates = (point) =>
  isCoordinate(point?.latitude, 85) && isCoordinate(point?.longitude, 180);

export const toLatLng = (point) => [
  Number(point.latitude),
  Number(point.longitude),
];

/** Great-circle distance between two [latitude, longitude] pairs. */
export function kilometresBetween([latA, lonA], [latB, lonB]) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(radians(latB - latA) / 2) ** 2 +
    Math.cos(radians(latA)) *
      Math.cos(radians(latB)) *
      Math.sin(radians(lonB - lonA) / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
