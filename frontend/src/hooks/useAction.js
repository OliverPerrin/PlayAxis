import { useCallback, useState } from "react";

/**
 * Runs something a person asked for, such as submitting a form, and tracks its
 * progress. `run` resolves to whether the task succeeded; a failure's message
 * is left in `error` for the page to show.
 */
export default function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (task) => {
    setBusy(true);
    setError("");
    try {
      await task();
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, run };
}
