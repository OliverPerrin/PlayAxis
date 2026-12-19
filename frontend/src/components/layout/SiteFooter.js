import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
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
  );
}
