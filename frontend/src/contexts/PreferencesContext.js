import { createContext, useContext } from "react";
import useStoredState from "../hooks/useStoredState";

const PreferencesContext = createContext();

export const usePreferences = () => useContext(PreferencesContext);

const DEFAULT_PREFERENCES = {
  units: "metric",
  location: {
    name: "London",
    country: "United Kingdom",
    latitude: 51.5072,
    longitude: -0.1276,
  },
};

/** A list kept on this device, and a way to add an item or take it out. */
function useCollection(storageKey, idField = "id") {
  const [items, setItems] = useStoredState(storageKey, []);
  const toggle = (item) =>
    setItems((current) => {
      const others = current.filter(
        (other) => other[idField] !== item[idField],
      );
      return others.length < current.length ? others : [...current, item];
    });
  return [items, toggle];
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useStoredState(
    "playaxis.preferences",
    DEFAULT_PREFERENCES,
  );
  const [saved, toggleSaved] = useCollection("playaxis.saved");
  const [savedPlaces, togglePlace] = useCollection("playaxis.places");
  const [followedTeams, toggleTeam] = useCollection("playaxis.teams", "idTeam");
  const update = (changes) =>
    setPreferences((current) => ({ ...current, ...changes }));

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        update,
        saved,
        toggleSaved,
        savedPlaces,
        togglePlace,
        followedTeams,
        toggleTeam,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}
