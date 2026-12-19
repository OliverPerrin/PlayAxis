import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Dialog from "./Dialog";
import { FEATURES } from "./navigation";

function matchingFeatures(query) {
  const wanted = query.toLowerCase();
  return FEATURES.filter(({ label, detail, sectionName, keywords = "" }) =>
    `${label} ${detail} ${sectionName} ${keywords}`
      .toLowerCase()
      .includes(wanted),
  );
}

/** Search across every page in the app. Opens with ⌘K or Ctrl+K. */
export default function FeatureFinder({ open, onClose }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const features = matchingFeatures(query);
  const term = query.trim();
  const eventSearch = `/events?q=${encodeURIComponent(term)}`;

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  function go(path) {
    onClose();
    navigate(path);
  }

  return (
    <Dialog
      className="feature-dialog"
      aria-label="Feature finder"
      open={open}
      onClose={onClose}
    >
      <div className="dialog-search">
        <MagnifyingGlassIcon />
        <input
          autoFocus
          aria-label="Find a feature"
          placeholder="Try goals, maps, clubs or live sport"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !term) return;
            event.preventDefault();
            go(features[0]?.to || eventSearch);
          }}
        />
        <button
          className="icon-button"
          aria-label="Close feature finder"
          onClick={onClose}
        >
          <XMarkIcon />
        </button>
      </div>
      <div className="feature-results">
        {features.map((feature) => (
          <Link key={feature.to} to={feature.to} onClick={onClose}>
            <span className={`directory-index lane-${feature.sectionId}`}>
              {feature.sectionName}
            </span>
            <div>
              <strong>{feature.label}</strong>
              <p>{feature.detail}</p>
            </div>
          </Link>
        ))}
        {!features.length && (
          <p className="muted">
            No feature found. You can search the sporting calendar below.
          </p>
        )}
      </div>
      {term && (
        <div className="dialog-footer">
          <button className="button secondary" onClick={() => go(eventSearch)}>
            Search sports events for “{query}”
          </button>
        </div>
      )}
    </Dialog>
  );
}
