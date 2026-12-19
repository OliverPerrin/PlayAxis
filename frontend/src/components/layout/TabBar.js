import { Link, NavLink } from "react-router-dom";
import { CentreMark } from "./marks";
import { SECTIONS } from "./navigation";

/** Section switcher along the bottom edge of small screens. */
export default function TabBar({ activeId }) {
  return (
    <nav className="tabbar" aria-label="Sections">
      <NavLink to="/" end className="tab">
        <span className="lane-number">
          <CentreMark />
        </span>
        Home
      </NavLink>
      {SECTIONS.map(({ id, name, home, lane }) => {
        const isActive = id === activeId;
        return (
          <Link
            key={id}
            to={home}
            className={`tab lane-${id} ${isActive ? "active" : ""}`}
            aria-current={isActive ? "true" : undefined}
          >
            <span className="lane-number">{lane}</span>
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
