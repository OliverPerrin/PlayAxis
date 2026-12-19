import { useCallback, useEffect, useRef, useState } from "react";
import { clearCache } from "../api";

const IDLE = { data: null, loading: false, error: null, errorStatus: null };
const LOADING = { ...IDLE, loading: true };

/**
 * Loads data for `key`, and again whenever the key changes. A null key loads
 * nothing. While the same key reloads, its previous data stays available.
 *
 * `reload()` fetches everything afresh. After a write, the API client has
 * already dropped the affected reads: `reload({ invalidate: false })`.
 */
export default function useResource(key, loader) {
  const latestLoader = useRef(loader);
  latestLoader.current = loader;
  const loadedKey = useRef(null);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState(key ? LOADING : IDLE);

  const reload = useCallback(({ invalidate = true } = {}) => {
    if (invalidate) clearCache();
    setState((previous) => ({ ...LOADING, data: previous.data }));
    setRevision((current) => current + 1);
  }, []);

  useEffect(() => {
    const isReload = loadedKey.current === key;
    loadedKey.current = key;
    if (!key) {
      setState(IDLE);
      return undefined;
    }
    let active = true;
    const load = latestLoader.current;
    const update = (next) => {
      if (active)
        setState((previous) => ({
          ...IDLE,
          data: isReload ? previous.data : null,
          ...next,
        }));
    };
    update({ loading: true });
    // Starting a microtask later skips effects StrictMode discards at once.
    Promise.resolve()
      .then(() => (active ? load() : undefined))
      .then((data) => update({ data }))
      .catch((error) =>
        update({ error: error.message, errorStatus: error.status || null }),
      );
    return () => {
      active = false;
    };
  }, [key, revision]);

  // On the render where the key changes, the state still describes the old one.
  const current = loadedKey.current === key;
  return { ...(current ? state : key ? LOADING : IDLE), reload };
}
