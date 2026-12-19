import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { SectionTitle } from "../ui";

export default function FollowedTeams() {
  const { followedTeams } = usePreferences();
  if (!followedTeams.length) return null;
  return (
    <section className="panel panel-pad">
      <SectionTitle title="Your teams.">
        <Link className="text-link" to="/matches">
          Match centre
        </Link>
      </SectionTitle>
      <div className="followed-teams">
        {followedTeams.map((team) => (
          <Link
            key={team.idTeam}
            className="followed-team"
            to={`/matches?team=${team.idTeam}`}
          >
            <strong>{team.strTeam}</strong>
            <p>{team.strLeague}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
