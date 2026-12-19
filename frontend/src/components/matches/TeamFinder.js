import { useState } from "react";
import { Link } from "react-router-dom";
import { searchTeams } from "../../api";
import { usePreferences } from "../../contexts/PreferencesContext";
import useResource from "../../hooks/useResource";
import { ResourceState, SearchField, SectionTitle } from "../ui";

function TeamResults({ resource, onSelect }) {
  const teams = resource.data?.teams || [];
  return (
    <ResourceState resource={resource}>
      {teams.length ? (
        <ul className="city-results">
          {teams.map((team) => (
            <li key={team.idTeam}>
              <button onClick={() => onSelect(team.idTeam)}>
                {team.strTeam}
                <span>{team.strLeague}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="source-note">No team found. Try the full name.</p>
      )}
    </ResourceState>
  );
}

/** Search for a team, or return to one that is already followed. */
export default function TeamFinder({ teamId, leaguePath, onSelect }) {
  const { followedTeams } = usePreferences();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const results = useResource(query ? `teams:${query}` : null, () =>
    searchTeams(query),
  );

  function search(event) {
    event.preventDefault();
    if (query === text.trim()) results.reload();
    else setQuery(text.trim());
  }

  return (
    <section className="panel panel-pad space-below">
      <SectionTitle title="Keep your team close.">
        {teamId && (
          <Link className="text-link" to={leaguePath}>
            Back to league fixtures
          </Link>
        )}
      </SectionTitle>
      <form className="toolbar flush" onSubmit={search}>
        <SearchField
          label="Search team"
          placeholder="Team name, for example Arsenal"
          value={text}
          onChange={setText}
          minLength={2}
          required
        />
        <button className="button secondary">Find team</button>
      </form>
      {query && (
        <TeamResults
          resource={results}
          onSelect={(id) => {
            setText("");
            setQuery("");
            onSelect(id);
          }}
        />
      )}
      {followedTeams.length > 0 && (
        <>
          <div className="followed-teams space-above">
            {followedTeams.map((team) => (
              <button
                key={team.idTeam}
                className={`followed-team ${team.idTeam === teamId ? "selected" : ""}`}
                onClick={() => onSelect(team.idTeam)}
              >
                <strong>{team.strTeam}</strong>
                <p>{team.strLeague}</p>
              </button>
            ))}
          </div>
          <p className="source-note">
            Followed teams are saved on this device.
          </p>
        </>
      )}
    </section>
  );
}
