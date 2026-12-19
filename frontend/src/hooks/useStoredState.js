import { useCallback, useState } from "react";

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** `useState` that remembers changes on this device. */
export default function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  const update = useCallback(
    (change) =>
      setValue((current) => {
        const next = typeof change === "function" ? change(current) : change;
        localStorage.setItem(key, JSON.stringify(next));
        return next;
      }),
    [key],
  );
  return [value, update];
}
