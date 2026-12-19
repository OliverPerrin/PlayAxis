import { XMarkIcon } from "@heroicons/react/24/outline";
import { usePreferences } from "../../contexts/PreferencesContext";
import LocationSearch from "../LocationSearch";
import Dialog from "./Dialog";

export default function CityDialog({ open, onClose }) {
  const { update } = usePreferences();
  return (
    <Dialog className="city-dialog" open={open} onClose={onClose}>
      <div className="dialog-body">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">Your starting point</p>
            <h2>Where are you playing?</h2>
          </div>
          <button
            className="icon-button"
            aria-label="Close location search"
            onClick={onClose}
          >
            <XMarkIcon />
          </button>
        </div>
        <LocationSearch
          onSelect={(location) => {
            update({ location });
            onClose();
          }}
        />
        <p className="source-note">
          This changes nearby places, local event search and weather on this
          device.
        </p>
      </div>
    </Dialog>
  );
}
