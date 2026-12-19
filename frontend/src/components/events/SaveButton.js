import { BookmarkIcon } from "@heroicons/react/24/outline";
import { usePreferences } from "../../contexts/PreferencesContext";

export default function SaveButton({ event, compact = false }) {
  const { saved, toggleSaved } = usePreferences();
  const isSaved = saved.some((item) => item.id === event.id);
  return (
    <button
      className={`${compact ? "icon-button" : "button secondary"} ${isSaved ? "is-saved" : ""}`}
      aria-label={`${isSaved ? "Unsave" : "Save"} ${event.name}`}
      aria-pressed={isSaved}
      onClick={() => toggleSaved(event)}
    >
      <BookmarkIcon />
      {!compact && (isSaved ? "Saved" : "Save event")}
    </button>
  );
}
