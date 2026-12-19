import { useState } from "react";
import { ShareIcon } from "@heroicons/react/24/outline";
import { calendarFile, downloadFile } from "../../utils/files";
import { directionsURL, safeURL } from "../../utils/links";
import { hasCoordinates } from "../../utils/places";
import { ExternalLink } from "../ui";
import SaveButton from "./SaveButton";

function CalendarButton({ event }) {
  const file = calendarFile(event);
  return (
    <button
      className="button secondary"
      disabled={!file}
      onClick={() =>
        downloadFile("playaxis-event.ics", file, "text/calendar;charset=utf-8")
      }
    >
      Add to calendar
    </button>
  );
}

function ShareButton({ title }) {
  const [feedback, setFeedback] = useState("");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setFeedback("Event link copied.");
      }
    } catch (error) {
      const wasDismissed = error.name === "AbortError";
      if (!wasDismissed)
        setFeedback("Copy the address from your browser to share this event.");
    }
  }

  return (
    <>
      <button className="button secondary" onClick={share}>
        <ShareIcon />
        Share event
      </button>
      {feedback && (
        <p role="status" className="inline-feedback">
          {feedback}
        </p>
      )}
    </>
  );
}

export default function EventActions({ event }) {
  const source = safeURL(event.url);
  return (
    <>
      {source && (
        <ExternalLink className="button primary" href={source}>
          Visit event source
        </ExternalLink>
      )}
      {hasCoordinates(event) && (
        <ExternalLink
          className="button secondary"
          href={directionsURL(event.latitude, event.longitude)}
        >
          Get directions
        </ExternalLink>
      )}
      <SaveButton event={event} />
      <CalendarButton event={event} />
      <ShareButton title={event.name} />
    </>
  );
}
