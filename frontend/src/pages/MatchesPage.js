import { Link, useSearchParams } from "react-router-dom";
import { getTeamEvents } from "../api";
import LeagueSelect from "../components/LeagueSelect";
import LeagueFixtures from "../components/matches/LeagueFixtures";
import TeamFinder from "../components/matches/TeamFinder";
import TeamFixtures from "../components/matches/TeamFixtures";
import { PageHeader } from "../components/ui";
import { usePreferences } from "../contexts/PreferencesContext";
import useResource from "../hooks/useResource";

// TheSportsDB's league ids, as our league keys.
const LEAGUE_BY_ID = {
  4328: "epl",
  4331: "bundesliga",
  4387: "nba",
  4391: "nfl",
  4380: "nhl",
  4424: "mlb",
};

export default function MatchesPage() {
  const { followedTeams } = usePreferences();
  const [params, setParams] = useSearchParams();
  const chosenLeague = params.get("sport") || "bundesliga";
  const teamId = params.get("team");
  const teamEvents = useResource(teamId && `team:${teamId}`, () =>
    getTeamEvents(teamId),
  );
  const team =
    teamEvents.data?.team ||
    followedTeams.find(({ idTeam }) => idTeam === teamId);
  const league = teamId ? LEAGUE_BY_ID[team?.idLeague] : chosenLeague;

  return (
    <>
      <PageHeader
        eyebrow="02 / FOLLOW"
        title="Match centre"
        description="Your leagues, your teams, and the next reason to care about the score."
      >
        <LeagueSelect
          value={league || ""}
          onChange={(sport) => setParams({ sport })}
          emptyOption={
            <option value="" disabled>
              Choose a league
            </option>
          }
        />
      </PageHeader>
      <div className="inline-links">
        {league && (
          <>
            <Link to={`/leaderboards?sport=${league}`}>
              Standings & records
            </Link>
            <Link to={`/events?sport=${league}`}>Calendar view</Link>
          </>
        )}
        <Link to="/watch">Watch live</Link>
      </div>
      <TeamFinder
        teamId={teamId}
        leaguePath={`/matches?sport=${league || chosenLeague}`}
        onSelect={(team) => setParams({ sport: chosenLeague, team })}
      />
      {teamId ? (
        <TeamFixtures team={team} resource={teamEvents} />
      ) : (
        <LeagueFixtures key={league} league={league} />
      )}
    </>
  );
}
