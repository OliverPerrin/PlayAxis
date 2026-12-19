import { useLocation } from "react-router-dom";
import { sectionFor } from "../layout/navigation";
import CourtLines from "./CourtLines";

/** The page title, painted on the playing surface of its section. */
export default function PageHeader({ eyebrow, title, description, children }) {
  const { pathname } = useLocation();
  const kind = sectionFor(pathname)?.id || "neutral";
  return (
    <header className={`page-heading court court-${kind}`}>
      <CourtLines kind={kind} />
      <div className="page-heading-text">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children && <div className="heading-actions">{children}</div>}
    </header>
  );
}
