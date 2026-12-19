import { Link } from "react-router-dom";
import { MapPinIcon } from "@heroicons/react/24/outline";
import { formatTime } from "../../utils/dates";
import { safeURL } from "../../utils/links";
import { RemoteImage } from "../ui";
import SaveButton from "./SaveButton";

function DateBlock({ start }) {
  const date = new Date(start);
  const isKnown = start && !Number.isNaN(date.getTime());
  return (
    <div className="event-date">
      <span>
        {isKnown
          ? date.toLocaleDateString(undefined, { month: "short" })
          : "Date"}
      </span>
      <strong>{isKnown ? date.getDate() : "TBC"}</strong>
    </div>
  );
}

export default function EventCard({ event }) {
  return (
    <article
      className={`event-card ${safeURL(event.image) ? "has-image" : ""}`}
    >
      <RemoteImage className="event-image" src={event.image} />
      <DateBlock start={event.start} />
      <div className="event-card-content">
        <div className="event-category">
          {event.league || event.sport || "Sport"}
        </div>
        <Link to={`/events/${encodeURIComponent(event.id)}`} state={{ event }}>
          <h3>{event.name}</h3>
        </Link>
        <p>
          <MapPinIcon />
          {event.venue || event.city || "Venue to be confirmed"}
        </p>
        <span className="muted small">
          {event.start
            ? formatTime(event.start)
            : event.date_text || "Time to be confirmed"}
        </span>
      </div>
      <SaveButton event={event} compact />
    </article>
  );
}
