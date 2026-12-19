export const browserTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** Reads an API date. Date-only values are calendar days, not UTC midnights. */
function parse(value) {
  if (!value) return null;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = day ? new Date(day[1], day[2] - 1, day[3]) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, options = {}) {
  const date = parse(value);
  if (!date) return "Date to be confirmed";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...options,
  });
}

export function formatTime(value) {
  const date = parse(value);
  if (!date) return "";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** A value for a `datetime-local` input, in the browser's time zone. */
export function toInputValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

/** The calendar day, as YYYY-MM-DD, that `date` falls on in `timeZone`. */
function dayIn(timeZone, date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Turns "today", "weekend" or "week" into the API's date filters. */
export function dateWindow(period, timeZone, now = new Date()) {
  if (period === "any") return {};
  const start = new Date(`${dayIn(timeZone, now)}T12:00:00Z`);
  const end = new Date(start);
  if (period === "weekend") {
    const isSunday = start.getUTCDay() === 0;
    if (!isSunday) start.setUTCDate(start.getUTCDate() + 6 - start.getUTCDay());
    end.setTime(start.getTime());
    if (!isSunday) end.setUTCDate(end.getUTCDate() + 1);
  } else if (period === "week") {
    end.setUTCDate(end.getUTCDate() + 6);
  }
  return {
    date_from: start.toISOString().slice(0, 10),
    date_to: end.toISOString().slice(0, 10),
  };
}

export function isWithin({ date_from, date_to }, event, timeZone) {
  if (!date_from && !date_to) return true;
  if (!event.start) return false;
  const isDateOnly = event.start.length === 10;
  const day = isDateOnly ? event.start : dayIn(timeZone, new Date(event.start));
  return (!date_from || day >= date_from) && (!date_to || day <= date_to);
}
