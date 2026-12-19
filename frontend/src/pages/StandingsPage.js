import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getStandings } from "../api";
import LeagueSelect from "../components/LeagueSelect";
import {
  EmptyPanel,
  PageHeader,
  ResourceState,
  SourceNote,
} from "../components/ui";
import useResource from "../hooks/useResource";

const REFRESH_DELAY = 20000;

/** Lets the stylesheet size rank and name columns, whatever the league. */
function columnKind(name) {
  if (/^(rank|pos|position|#)$/i.test(name)) return "rank";
  if (/^(team|driver|constructor|player|name)$/i.test(name)) return "name";
  return undefined;
}

/** "20262027" is how the NHL writes 2026 / 2027. */
const formatSeason = (season) =>
  String(season).replace(/^(\d{4})(\d{4})$/, "$1 / $2");

function StandingsTable({ name, season, columns, rows }) {
  return (
    <section className="panel">
      <div className="table-wrap">
        <table>
          <caption>
            {name}
            {season && (
              <span className="season">Season {formatSeason(season)}</span>
            )}
          </caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th scope="col" key={column} data-col={columnKind(column)}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column} data-col={columnKind(column)}>
                    {row[column] ?? "Not available"}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={columns.length}>
                  No standings have been published for this season.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Notice({ children }) {
  return (
    <div className="notice">
      <p>{children}</p>
    </div>
  );
}

export default function StandingsPage() {
  const [params, setParams] = useSearchParams();
  const sport = params.get("sport") || "bundesliga";
  const resource = useResource(`standings:${sport}`, () => getStandings(sport));
  const { tables, season, coverage, pending, stale, limited } =
    resource.data || {};

  // The API is still collecting this season: ask again shortly.
  const { reload } = resource;
  useEffect(() => {
    if (!pending) return undefined;
    const timer = setTimeout(reload, REFRESH_DELAY);
    return () => clearTimeout(timer);
  }, [pending, reload]);

  return (
    <>
      <PageHeader
        eyebrow="See where they stand"
        title="League standings"
        description="Real tables and championship points, with each source and season clearly shown."
      >
        <LeagueSelect
          value={sport}
          onChange={(next) => setParams({ sport: next })}
        />
      </PageHeader>
      <div className="inline-links">
        <Link to={`/matches?sport=${sport}`}>Fixtures & results</Link>
        <Link to={`/events?sport=${sport}`}>Calendar</Link>
      </div>
      <ResourceState resource={resource}>
        {(pending || limited) && <Notice>{coverage}</Notice>}
        {stale && (
          <Notice>
            Showing the last complete records while a refresh runs in the
            background.
          </Notice>
        )}
        {tables?.length ? (
          tables.map((table) => (
            <StandingsTable key={table.name} season={season} {...table} />
          ))
        ) : pending ? (
          <EmptyPanel title="Preparing complete season records">
            This page will check again automatically. You can explore fixtures
            while it refreshes.
          </EmptyPanel>
        ) : (
          <EmptyPanel title="No table is available yet">
            Try another league or refresh in a moment. Coverage is described
            below.
          </EmptyPanel>
        )}
      </ResourceState>
      <SourceNote data={resource.data} />
    </>
  );
}
