import { usePreferences } from "../../contexts/PreferencesContext";
import { EmptyState, ResourceState, SourceNote } from "../ui";
import MatchCard from "./MatchCard";

function FollowButton({ team }) {
  const { followedTeams, toggleTeam } = usePreferences();
  const isFollowed = followedTeams.some(({ idTeam }) => idTeam === team.idTeam);
  return (
    <button
      className="follow-button"
      aria-pressed={isFollowed}
      onClick={() => toggleTeam(team)}
    >
      {isFollowed ? "Following team" : "Follow this team"}
    </button>
  );
}

export default function TeamFixtures({ team, resource }) {
  const fixtures = resource.data?.upcoming || [];
  return (
    <ResourceState resource={resource}>
      <section className="panel">
        <div className="panel-pad section-title flush">
          <div>
            <p className="eyebrow">UPCOMING FIXTURES</p>
            <h2>{team?.strTeam || "Selected team"}</h2>
          </div>
          {team && <FollowButton team={team} />}
        </div>
        {fixtures.length ? (
          fixtures.map((match) => <MatchCard key={match.id} match={match} />)
        ) : (
          <EmptyState title="No upcoming fixture is available yet.">
            Follow this team and check back when its schedule is published.
          </EmptyState>
        )}
        <div className="panel-note">
          <SourceNote data={resource.data} />
        </div>
      </section>
    </ResourceState>
  );
}
