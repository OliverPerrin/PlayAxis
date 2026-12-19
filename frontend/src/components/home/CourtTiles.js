import { Link } from "react-router-dom";
import { CourtLines } from "../ui";

// The opening view is a sports complex seen from above: one court per way in.
const COURTS = [
  {
    kind: "play",
    label: "Events",
    title: "Go somewhere.",
    action: "Find events",
    to: "/local",
    links: [
      ["/map", "Explore the map"],
      ["/saved", "Saved plans"],
      ["/sessions/new", "Organise a session"],
    ],
  },
  {
    kind: "train",
    label: "Athletics",
    title: "Get active.",
    action: "Log activity",
    to: "/log-workout",
    links: [
      ["/goals", "Your goals"],
      ["/mystats", "Activity journal"],
    ],
  },
  {
    kind: "connect",
    label: "Community",
    title: "Find your people.",
    action: "Clubs & groups",
    to: "/clubs",
    links: [["/community", "Community feed"]],
  },
  {
    kind: "follow",
    label: "Matchday",
    title: "Follow the game.",
    action: "Match centre",
    to: "/matches",
    links: [
      ["/leaderboards", "Standings"],
      ["/events", "Sports calendar"],
    ],
  },
  {
    kind: "gaming",
    label: "Gaming",
    title: "Find your game.",
    action: "Watch gaming",
    to: "/watch?category=esports",
    links: [
      ["/watch?category=chess", "Live chess"],
      ["/clubs?activity=gaming", "Gaming groups"],
    ],
  },
];

export default function CourtTiles() {
  return (
    <nav className="complex" aria-label="Find your starting point">
      {COURTS.map(({ kind, label, title, action, to, links }) => (
        <section key={kind} className={`court court-tile court-${kind}`}>
          <CourtLines kind={kind} />
          <Link className="tile-main" to={to}>
            <span className="eyebrow">{label}</span>
            <h2>{title}</h2>
            <span className="tile-action">{action}</span>
          </Link>
          <div className="tile-links">
            {links.map(([path, text]) => (
              <Link key={path} to={path}>
                {text}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}
