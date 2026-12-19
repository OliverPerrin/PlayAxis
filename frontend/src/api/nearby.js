import { browserTimeZone } from "../utils/dates";
import { cached } from "./client";

const HOUR = 3600000;

export const searchLocations = (query) =>
  cached(`/locations?q=${encodeURIComponent(query)}`, HOUR);

export const getWeather = (latitude, longitude) =>
  cached(
    `/weather?lat=${latitude}&lon=${longitude}&hourly=true&hours=12`,
    600000,
  );

export const getPlaces = (latitude, longitude, radius) =>
  cached(
    `/places?lat=${latitude.toFixed(3)}&lon=${longitude.toFixed(3)}&radius=${radius}`,
    HOUR,
  );

export function searchLocalEvents(location, sport, dates = {}) {
  const { name, country, timezone, latitude, longitude } = location;
  const hasPoint = Number.isFinite(latitude) && Number.isFinite(longitude);
  const params = new URLSearchParams({
    city: name,
    country: country || "",
    tz: timezone || browserTimeZone(),
    sport,
    ...dates,
    ...(hasPoint && { lat: latitude.toFixed(2), lon: longitude.toFixed(2) }),
  });
  return cached(`/discovery/events?${params}`, HOUR);
}
