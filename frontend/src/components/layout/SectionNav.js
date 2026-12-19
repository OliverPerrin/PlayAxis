import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import { canHover } from "../../utils/browser";
import { SECTIONS } from "./navigation";

const HOVER_CLOSE_DELAY = 160;

/** Which menu is open. Menus open on hover only where a pointer can hover. */
function useOpenMenu() {
  const [openId, setOpenId] = useState(null);
  const closeTimer = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setOpenId(null), [pathname]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!openId) return undefined;
    function closeOutside(event) {
      if (!event.target.closest?.(".section-item")) setOpenId(null);
    }
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      const toggle = document.querySelector(`[aria-controls="menu-${openId}"]`);
      if (toggle?.parentElement.contains(document.activeElement))
        toggle.focus();
      setOpenId(null);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openId]);

  return {
    openId,
    close: () => setOpenId(null),
    closeIfOpen: (id) =>
      setOpenId((current) => (current === id ? null : current)),
    hoverOpen(id) {
      if (!canHover()) return;
      clearTimeout(closeTimer.current);
      setOpenId(id);
    },
    hoverClose() {
      clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(() => setOpenId(null), HOVER_CLOSE_DELAY);
    },
    // A mouse click on a menu that hover already opened keeps it open;
    // keyboard and touch toggle it.
    press(id, event) {
      const keepOpen = event.detail > 0 && canHover();
      setOpenId((current) => (current === id && !keepOpen ? null : id));
    },
  };
}

function SectionMenu({ section, onNavigate }) {
  return (
    <div className="section-menu" id={`menu-${section.id}`}>
      <div className={`section-menu-card court court-${section.id}`}>
        <p className="menu-lede">{section.description}</p>
        <ul>
          {section.links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end onClick={onNavigate}>
                <strong>{link.label}</strong>
                <span>{link.detail}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function SectionNav({ activeId }) {
  const menu = useOpenMenu();
  return (
    <nav className="sections" aria-label="Main navigation">
      {SECTIONS.map((section) => {
        const { id, name } = section;
        const isOpen = menu.openId === id;
        const isActive = activeId === id;
        return (
          <div
            key={id}
            className={`section-item lane-${id}${isActive ? " active" : ""}${isOpen ? " open" : ""}`}
            onMouseEnter={() => menu.hoverOpen(id)}
            onMouseLeave={menu.hoverClose}
            onBlur={({ relatedTarget, currentTarget }) => {
              // Tabbing out closes the menu. Clicking elsewhere is handled by
              // the pointerdown listener.
              if (relatedTarget && !currentTarget.contains(relatedTarget))
                menu.closeIfOpen(id);
            }}
          >
            <Link
              to={section.home}
              className="section-link"
              aria-current={isActive ? "true" : undefined}
            >
              <span className="lane-number">{section.lane}</span>
              <span className="section-name" data-label={name}>
                {name}
              </span>
            </Link>
            <button
              type="button"
              className="section-toggle"
              aria-label={`${name} pages`}
              aria-expanded={isOpen}
              aria-controls={`menu-${id}`}
              onClick={(event) => menu.press(id, event)}
            >
              <ChevronDownIcon />
            </button>
            {isOpen && (
              <SectionMenu section={section} onNavigate={menu.close} />
            )}
          </div>
        );
      })}
    </nav>
  );
}
