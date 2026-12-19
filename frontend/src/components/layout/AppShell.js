import { useCallback, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import CityDialog from "./CityDialog";
import FeatureFinder from "./FeatureFinder";
import { sectionFor } from "./navigation";
import SiteFooter from "./SiteFooter";
import TabBar from "./TabBar";
import TopBar from "./TopBar";

const FINDER = "finder";
const CITY = "city";

/** Everything around a page: navigation, dialogs and footer. */
export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  const [dialog, setDialog] = useState(null);
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => window.scrollTo(0, 0), [pathname]);

  useEffect(() => {
    function openFinder(event) {
      const isShortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (!isShortcut) return;
      event.preventDefault();
      setDialog(FINDER);
    }
    window.addEventListener("keydown", openFinder);
    return () => window.removeEventListener("keydown", openFinder);
  }, []);

  return (
    <div className={`app-shell section-${section?.id || "home"}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar
        activeId={section?.id}
        onFindFeature={() => setDialog(FINDER)}
        onChangeCity={() => setDialog(CITY)}
      />
      {section && (
        <nav className="section-tabs" aria-label={`${section.name} features`}>
          <div className="section-tabs-inner">
            {section.links.map((link) => (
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
      <SiteFooter />
      <TabBar activeId={section?.id} />
      <FeatureFinder open={dialog === FINDER} onClose={closeDialog} />
      <CityDialog open={dialog === CITY} onClose={closeDialog} />
    </div>
  );
}
