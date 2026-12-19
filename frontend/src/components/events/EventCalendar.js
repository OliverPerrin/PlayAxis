import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SIX_WEEKS = 42;

const firstOfMonth = (date, offset = 0) =>
  new Date(date.getFullYear(), date.getMonth() + offset, 1);

/** Six whole weeks, starting on the Monday on or before the 1st. */
function daysAround(month) {
  const monday = new Date(month);
  monday.setDate(1 - ((month.getDay() + 6) % 7));
  return Array.from({ length: SIX_WEEKS }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function groupByDay(events) {
  const days = new Map();
  for (const event of events) {
    const day = new Date(event.start).toDateString();
    days.set(day, [...(days.get(day) || []), event]);
  }
  return days;
}

export default function EventCalendar({ events }) {
  const [month, setMonth] = useState(() => firstOfMonth(new Date()));
  const eventsByDay = useMemo(() => groupByDay(events), [events]);
  const today = new Date().toDateString();

  return (
    <section>
      <div className="calendar-toolbar">
        <h2>
          {month.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <div>
          <button
            className="button secondary"
            onClick={() => setMonth(firstOfMonth(month, -1))}
          >
            Previous
          </button>
          <button
            className="button secondary"
            onClick={() => setMonth(firstOfMonth(new Date()))}
          >
            Today
          </button>
          <button
            className="button secondary"
            onClick={() => setMonth(firstOfMonth(month, 1))}
          >
            Next
          </button>
        </div>
      </div>
      <div className="calendar">
        {WEEKDAYS.map((weekday) => (
          <div className="calendar-header" key={weekday}>
            {weekday}
          </div>
        ))}
        {daysAround(month).map((date) => {
          const day = date.toDateString();
          const isOtherMonth = date.getMonth() !== month.getMonth();
          return (
            <div
              key={day}
              className={`calendar-day ${isOtherMonth ? "other" : ""} ${day === today ? "today" : ""}`}
            >
              <time dateTime={date.toISOString()}>{date.getDate()}</time>
              {eventsByDay.get(day)?.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  state={{ event }}
                  title={event.name}
                >
                  {event.name}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
      <p className="source-note">
        Only events available in the selected provider feed are shown.
      </p>
    </section>
  );
}
