import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  MagnifyingGlassIcon,
  SunIcon,
  MoonIcon,
  XMarkIcon,
  MapPinIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { NAV_GROUPS, ALL_FEATURES, sectionFor } from "./navigation";
import LocationSearch from "../LocationSearch";

// The home marker is a centre circle: where every game starts.
function CentreMark() {
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <circle cx="13" cy="13" r="6.5" />
      <path d="M13 1v24" />
    </svg>
  );
}

// Four surfaces divided by two axes: the mark is the whole idea in a square.
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <clipPath id="brand-mark-clip">
        <rect width="64" height="64" rx="15" />
      </clipPath>
      <g clipPath="url(#brand-mark-clip)">
        <path fill="var(--sun)" d="M0 0h32v32H0z" />
        <path fill="var(--court)" d="M32 0h32v32H32z" />
        <path fill="var(--orchid)" d="M0 32h32v32H0z" />
        <path fill="var(--clay)" d="M32 32h32v32H32z" />
        <path stroke="#fff" strokeWidth="4" d="M32 0v64M0 32h64" />
        <circle
          cx="32"
          cy="32"
          r="12"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}

// Menus open on hover only where a pointer can hover; touch uses the toggle.
function canHover() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover)").matches
  );
}

function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="PlayAxis overview">
      <BrandMark />
      <span className="wordmark-play">PLAY</span>
      <span className="wordmark-axis">AXIS</span>
    </Link>
  );
}

export default function AppShell({ children }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { preferences, update } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();
  const finder = useRef(null);
  const cityDialog = useRef(null);
  const [query, setQuery] = useState("");
  // Which section's menu is open in the top bar, if any.
  const [menu, setMenu] = useState(null);
  const closeTimer = useRef(null);
  const group = sectionFor(location.pathname);
  const features = ALL_FEATURES.filter((f) =>
    `${f.label} ${f.detail} ${f.groupName} ${f.keywords || ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  useEffect(() => {
    finder.current?.close();
    cityDialog.current?.close();
    setMenu(null);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    if (!menu) return undefined;
    function down(e) {
      if (!e.target.closest?.(".section-item")) setMenu(null);
    }
    function key(e) {
      if (e.key !== "Escape") return;
      const toggle = document.querySelector(`[aria-controls="menu-${menu}"]`);
      if (toggle?.parentElement.contains(document.activeElement))
        toggle.focus();
      setMenu(null);
    }
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  function hoverOpen(id) {
    if (!canHover()) return;
    clearTimeout(closeTimer.current);
    setMenu(id);
  }
  function hoverClose() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenu(null), 160);
  }
  useEffect(() => {
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        finder.current?.showModal();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function openFinder() {
    setQuery("");
    finder.current.showModal();
  }
  return (
    <div className={`app-shell section-${group?.id || "home"}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Wordmark />
          <nav className="sections" aria-label="Main navigation">
            {NAV_GROUPS.map((g) => {
              const open = menu === g.id;
              const active = group?.id === g.id;
              return (
                <div
                  key={g.id}
                  className={`section-item lane-${g.id}${active ? " active" : ""}${open ? " open" : ""}`}
                  onMouseEnter={() => hoverOpen(g.id)}
                  onMouseLeave={hoverClose}
                  onBlur={(e) => {
                    // Tabbing out closes the menu; a click elsewhere is
                    // handled by the pointerdown listener.
                    if (
                      e.relatedTarget &&
                      !e.currentTarget.contains(e.relatedTarget)
                    )
                      setMenu((m) => (m === g.id ? null : m));
                  }}
                >
                  <Link
                    to={g.home}
                    className="section-link"
                    aria-current={active ? "true" : undefined}
                  >
                    <span className="lane-number">{Number(g.number)}</span>
                    <span className="section-name" data-label={g.name}>
                      {g.name}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="section-toggle"
                    aria-label={`${g.name} pages`}
                    aria-expanded={open}
                    aria-controls={`menu-${g.id}`}
                    onClick={(e) => {
                      // A mouse click on a menu that hover already opened
                      // keeps it open; keyboard and touch toggle it.
                      const keepOpen = e.detail > 0 && canHover();
                      setMenu((m) => (m === g.id && !keepOpen ? null : g.id));
                    }}
                  >
                    <ChevronDownIcon />
                  </button>
                  {open && (
                    <div className="section-menu" id={`menu-${g.id}`}>
                      <div className={`section-menu-card court court-${g.id}`}>
                        <p className="menu-lede">{g.description}</p>
                        <ul>
                          {g.links.map((link) => (
                            <li key={link.to}>
                              <NavLink
                                to={link.to}
                                end
                                onClick={() => setMenu(null)}
                              >
                                <strong>{link.label}</strong>
                                <span>{link.detail}</span>
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          <div className="bar-tools">
            <button className="finder-trigger" onClick={openFinder}>
              <MagnifyingGlassIcon />
              <span>All features</span>
              <kbd aria-hidden="true">⌘K</kbd>
            </button>
            <button
              className="location-control"
              aria-label={`Change city. Currently ${preferences.location.name}`}
              onClick={() => cityDialog.current.showModal()}
            >
              <MapPinIcon />
              <span>{preferences.location.name}</span>
            </button>
            <button
              className="icon-button"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              onClick={toggleTheme}
            >
              {theme === "light" ? <MoonIcon /> : <SunIcon />}
            </button>
            <Link
              className={
                user ? "icon-button account-control" : "account-control sign-in"
              }
              to={user ? "/profile" : "/auth"}
              aria-label={user ? "Your profile" : "Sign in"}
            >
              {user ? (
                <span className="account-initials">
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
              ) : (
                <>
                  <UserCircleIcon />
                  <span>Sign in</span>
                </>
              )}
            </Link>
          </div>
        </div>
      </header>
      {group && (
        <nav className="section-tabs" aria-label={`${group.name} features`}>
          <div className="section-tabs-inner">
            {group.links.map((link) => (
              <NavLink key={link.to} to={link.to} end>
                {link.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
      <main id="main" tabIndex={-1} className="page-content">
        {children}
      </main>
      <footer className="site-footer">
        <p>
          <strong>PlayAxis</strong> Sport. Gaming. Good plans.
        </p>
        <nav aria-label="About and legal">
          <Link to="/settings">Settings</Link>
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/contact">Contact</Link>
        </nav>
        <span>© {new Date().getFullYear()} PlayAxis</span>
      </footer>
      <nav className="tabbar" aria-label="Sections">
        <NavLink to="/" end className="tab tab-home">
          <span className="lane-number">
            <CentreMark />
          </span>
          Home
        </NavLink>
        {NAV_GROUPS.map((g) => (
          <Link
            key={g.id}
            to={g.home}
            className={`tab lane-${g.id} ${group?.id === g.id ? "active" : ""}`}
            aria-current={group?.id === g.id ? "true" : undefined}
          >
            <span className="lane-number">{Number(g.number)}</span>
            {g.name}
          </Link>
        ))}
      </nav>
      <dialog
        ref={finder}
        className="feature-dialog"
        aria-label="Feature finder"
        onClick={(e) => {
          if (e.target === e.currentTarget) finder.current.close();
        }}
      >
        <div className="dialog-search">
          <MagnifyingGlassIcon />
          <input
            autoFocus
            aria-label="Find a feature"
            placeholder="Try goals, maps, clubs or live sport"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim()) {
                e.preventDefault();
                finder.current.close();
                navigate(
                  features.length
                    ? features[0].to
                    : `/events?q=${encodeURIComponent(query.trim())}`,
                );
              }
            }}
          />
          <button
            className="icon-button"
            aria-label="Close feature finder"
            onClick={() => finder.current.close()}
          >
            <XMarkIcon />
          </button>
        </div>
        <div className="feature-results">
          {features.map((f) => (
            <Link key={f.to} to={f.to} onClick={() => finder.current.close()}>
              <span className={`directory-index lane-${f.group}`}>
                {f.groupName}
              </span>
              <div>
                <strong>{f.label}</strong>
                <p>{f.detail}</p>
              </div>
            </Link>
          ))}
          {!features.length && (
            <p className="muted">
              No feature found. You can search the sporting calendar below.
            </p>
          )}
        </div>
        {query.trim() && (
          <div className="dialog-footer">
            <button
              className="button secondary"
              onClick={() => {
                finder.current.close();
                navigate(`/events?q=${encodeURIComponent(query.trim())}`);
              }}
            >
              Search sports events for “{query}”
            </button>
          </div>
        )}
      </dialog>
      <dialog
        ref={cityDialog}
        className="city-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) cityDialog.current.close();
        }}
      >
        <div className="dialog-body">
          <div className="dialog-heading">
            <div>
              <p className="eyebrow">Your starting point</p>
              <h2>Where are you playing?</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Close location search"
              onClick={() => cityDialog.current.close()}
            >
              <XMarkIcon />
            </button>
          </div>
          <LocationSearch
            onSelect={(city) => {
              update({ location: city });
              cityDialog.current.close();
            }}
          />
          <p className="source-note">
            This changes nearby places, local event search and weather on this
            device.
          </p>
        </div>
      </dialog>
    </div>
  );
}
