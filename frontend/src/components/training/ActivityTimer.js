import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useStoredState from "../../hooks/useStoredState";

const STORAGE_KEY = "playaxis.activityTimer";
const LONGEST_ACTIVITY = 7 * 24 * 60 * 60; // Seconds
// `elapsed` is the seconds before the last pause, `started` when the timer was
// last resumed and `origin` when the activity began.
const STOPPED = { elapsed: 0, started: null, origin: null };

export const clearActivityTimer = () => localStorage.removeItem(STORAGE_KEY);

function useActivityTimer() {
  const [timer, setTimer] = useStoredState(STORAGE_KEY, STOPPED);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!timer.started) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer.started]);

  const secondsAt = (time) =>
    timer.elapsed +
    (timer.started
      ? Math.max(0, Math.floor((time - timer.started) / 1000))
      : 0);

  return {
    running: !!timer.started,
    seconds: secondsAt(now),
    origin: timer.origin,
    start() {
      const started = Date.now();
      setNow(started);
      setTimer({ ...timer, started, origin: timer.origin || started });
    },
    pause: () =>
      setTimer({ ...timer, elapsed: secondsAt(Date.now()), started: null }),
    reset: () => setTimer(STOPPED),
  };
}

const formatClock = (seconds) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

function LogTimeLink({ seconds, origin }) {
  if (seconds > LONGEST_ACTIVITY)
    return (
      <Link className="button secondary" to="/log-workout">
        Enter time manually
      </Link>
    );
  const params = new URLSearchParams({
    duration: seconds,
    started: new Date(origin).toISOString(),
  });
  return (
    <Link className="button secondary" to={`/log-workout?${params}`}>
      Use this time
    </Link>
  );
}

export default function ActivityTimer() {
  const { running, seconds, origin, start, pause, reset } = useActivityTimer();
  return (
    <section className="panel timer-panel">
      <div>
        <p className="eyebrow">TIME TO MOVE</p>
        <h2>A little time for yourself.</h2>
        <p className="source-note">
          Start the timer, pause when you’re done, then use the time in your
          activity log.
        </p>
      </div>
      <div className="timer-controls">
        <output aria-label="Elapsed activity time" className="timer-clock">
          {formatClock(seconds)}
        </output>
        <div className="form-actions">
          {running ? (
            <button className="button primary" onClick={pause}>
              Pause timer
            </button>
          ) : (
            <button className="button primary" onClick={start}>
              {seconds ? "Resume" : "Start timer"}
            </button>
          )}
          {!running && seconds > 0 && (
            <>
              <LogTimeLink seconds={seconds} origin={origin} />
              <button className="text-button" onClick={reset}>
                Reset
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
