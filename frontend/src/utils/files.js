import { safeURL } from "./links";

export function downloadFile(name, content, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export const downloadJSON = (name, data) =>
  downloadFile(name, JSON.stringify(data, null, 2), "application/json");

const escapeText = (text) =>
  String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");

const calendarStamp = (date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

// iCalendar lines are folded: continuations start with a space.
const fold = (line) => line.match(/.{1,70}/gu)?.join("\r\n ") || "";

/** An iCalendar file for one event, or null when its date is unknown. */
export function calendarFile(event) {
  const start = new Date(event.start);
  if (!event.start || Number.isNaN(start.getTime())) return null;
  const place = [event.venue, event.city].filter(Boolean).join(", ");
  const url = safeURL(event.url);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlayAxis//Sporting Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${escapeText(event.id)}@playaxis`,
    `DTSTAMP:${calendarStamp(new Date())}`,
    `DTSTART:${calendarStamp(start)}`,
    `SUMMARY:${escapeText(event.name)}`,
    `LOCATION:${escapeText(place)}`,
    `DESCRIPTION:${escapeText(event.description || "Check the event source for current details.")}`,
    ...(url ? [`URL:${url}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}
