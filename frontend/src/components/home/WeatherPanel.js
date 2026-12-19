import { Link } from "react-router-dom";
import { CloudIcon, SunIcon } from "@heroicons/react/24/outline";
import { getWeather } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { formatTime } from "../../utils/dates";
import { ResourceState } from "../ui";

const toFahrenheit = (celsius) => (celsius * 9) / 5 + 32;

/** Every third hour, four times: the rest of a typical outing. */
const outlook = (hourly = []) =>
  hourly.filter((_, index) => index % 3 === 0).slice(0, 4);

function Conditions({ weather, imperial }) {
  const { current, hourly } = weather;
  const wind = imperial
    ? `${Math.round(current.windspeed_mph)} mph`
    : `${Math.round(current.windspeed_kmh)} km/h`;
  return (
    <>
      <div className="weather-temp">
        {Math.round(imperial ? current.temperature_f : current.temperature_c)}°
        <span>{imperial ? "F" : "C"}</span>
      </div>
      <p className="weather-description">{current.description}</p>
      <div className="weather-details">
        <span>Wind {wind}</span>
        <Link to="/settings" className="text-link">
          Change city
        </Link>
      </div>
      <div className="forecast">
        {outlook(hourly).map(({ time, temperature_c }) => (
          <div key={time}>
            {formatTime(time)}
            <strong>
              {Math.round(
                imperial ? toFahrenheit(temperature_c) : temperature_c,
              )}
              °
            </strong>
          </div>
        ))}
      </div>
      <p className="source-note">
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Weather by Open-Meteo
        </a>
        . Forecast times use your device’s timezone.
      </p>
    </>
  );
}

export default function WeatherPanel() {
  const { location, units } = usePreferences().preferences;
  const { latitude, longitude, name } = location;
  const resource = useResource(`weather:${latitude}:${longitude}`, () =>
    getWeather(latitude, longitude),
  );
  const isCloudy = resource.data?.current.weather_code > 1;
  return (
    <section className="panel weather-panel">
      <div className="weather-top">
        <div>
          <p className="mini-heading">Outdoors today</p>
          <p className="small muted">{name}</p>
        </div>
        {isCloudy ? <CloudIcon /> : <SunIcon />}
      </div>
      <ResourceState resource={resource}>
        {resource.data && (
          <Conditions weather={resource.data} imperial={units === "imperial"} />
        )}
      </ResourceState>
    </section>
  );
}
