import { Link } from "react-router-dom";
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  MoonIcon,
  SunIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTheme } from "../../contexts/ThemeContext";
import { initials } from "../../utils/text";
import { BrandMark } from "./marks";
import SectionNav from "./SectionNav";

function AccountLink() {
  const { user } = useAuth();
  if (user)
    return (
      <Link className="icon-button" to="/profile" aria-label="Your profile">
        <span className="account-initials">{initials(user.username)}</span>
      </Link>
    );
  return (
    <Link className="sign-in" to="/auth" aria-label="Sign in">
      <UserCircleIcon />
      <span>Sign in</span>
    </Link>
  );
}

export default function TopBar({ activeId, onFindFeature, onChangeCity }) {
  const { theme, toggleTheme } = useTheme();
  const { location } = usePreferences().preferences;
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="wordmark" aria-label="PlayAxis overview">
          <BrandMark />
          <span className="wordmark-play">PLAY</span>
          <span className="wordmark-axis">AXIS</span>
        </Link>
        <SectionNav activeId={activeId} />
        <div className="bar-tools">
          <button className="finder-trigger" onClick={onFindFeature}>
            <MagnifyingGlassIcon />
            <span>All features</span>
            <kbd aria-hidden="true">⌘K</kbd>
          </button>
          <button
            className="location-control"
            aria-label={`Change city. Currently ${location.name}`}
            onClick={onChangeCity}
          >
            <MapPinIcon />
            <span>{location.name}</span>
          </button>
          <button
            className="icon-button"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            onClick={toggleTheme}
          >
            {theme === "light" ? <MoonIcon /> : <SunIcon />}
          </button>
          <AccountLink />
        </div>
      </div>
    </header>
  );
}
