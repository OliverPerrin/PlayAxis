import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { formatDate, formatTime } from "../../utils/dates";

function Fact({ Icon, title, children }) {
  return (
    <div className="detail-fact">
      {Icon && <Icon />}
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </div>
  );
}

/** When and where an event is, and whether it is still on. */
export default function EventFacts({ event }) {
  const date =
    event.date_text ||
    formatDate(event.start, { weekday: "long", year: "numeric" });
  return (
    <>
      <Fact Icon={CalendarDaysIcon} title={date}>
        {formatTime(event.start)} · Local time
      </Fact>
      <Fact Icon={MapPinIcon} title={event.venue || "Venue to be confirmed"}>
        {[event.city, event.country].filter(Boolean).join(", ")}
      </Fact>
      {event.status && (
        <Fact Icon={ClockIcon} title="Event status">
          {event.status}
        </Fact>
      )}
      {event.price && <Fact title="Listed admission">{event.price}</Fact>}
    </>
  );
}
