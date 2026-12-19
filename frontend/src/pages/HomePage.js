import { Link } from "react-router-dom";
import CourtTiles from "../components/home/CourtTiles";
import FixturePicks from "../components/home/FixturePicks";
import FollowedTeams from "../components/home/FollowedTeams";
import GoalsSummary from "../components/home/GoalsSummary";
import LiveGaming from "../components/home/LiveGaming";
import NearbySessions from "../components/home/NearbySessions";
import NextSteps from "../components/home/NextSteps";
import WeatherPanel from "../components/home/WeatherPanel";
import WeekSummary from "../components/home/WeekSummary";
import { useAuth } from "../contexts/AuthContext";

function Greeting({ user }) {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <div className="home-greeting">
      <div>
        <p className="field-date">
          {today}
          {user ? ` · ${user.username}` : ""}
        </p>
        <h1>What’s your next move?</h1>
      </div>
      <Link className="button secondary" to="/saved">
        Your saved plans
      </Link>
    </div>
  );
}

function ClubsInvitation() {
  return (
    <section className="photo-note panel">
      <img
        src="/images/track-runner.jpg"
        alt="Runner on an outdoor track"
        loading="lazy"
      />
      <div className="photo-caption">
        <strong>There’s a place for your pace.</strong>
        <Link className="small" to="/clubs">
          Find your people
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  return (
    <>
      <Greeting user={user} />
      <CourtTiles />
      {user && <NextSteps />}
      <div className="daily-grid">
        <div className="daily-main">
          {user && <WeekSummary />}
          <NearbySessions />
          <FixturePicks />
          <LiveGaming />
          <FollowedTeams />
        </div>
        <aside className="daily-aside">
          <WeatherPanel />
          {user && <GoalsSummary />}
          <ClubsInvitation />
        </aside>
      </div>
    </>
  );
}
