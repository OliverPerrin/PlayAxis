import { useState } from "react";

/** Asks the browser where this device is, only when `locate` is called. */
export default function useDeviceLocation() {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  function locate(onLocated) {
    setError("");
    if (!navigator.geolocation) {
      setError("Location is unavailable. Search for a city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        onLocated({
          name: "Your location",
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      () => {
        setLocating(false);
        setError(
          "We couldn’t access your location. Allow location access or search for a city.",
        );
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  return { locating, error, locate, clearError: () => setError("") };
}
