import { Link } from "react-router-dom";
import { listSports } from "../api";
import { PageHeader, ResourceState } from "../components/ui";
import useResource from "../hooks/useResource";

function SportCard({ number, sport }) {
  return (
    <article className="panel sport-card">
      <span className="sport-number">{String(number).padStart(2, "0")}</span>
      <p className="eyebrow">{sport.sport}</p>
      <h2>{sport.name}</h2>
      <div className="inline-links">
        <Link to={`/matches?sport=${sport.key}`}>Fixtures & results</Link>
        <Link to={`/leaderboards?sport=${sport.key}`}>Table & records</Link>
      </div>
      <details className="coverage-details">
        <summary>Coverage & source</summary>
        <p className="source-note">
          {sport.coverage} {sport.source}.
        </p>
      </details>
    </article>
  );
}

export default function DiscoverPage() {
  const resource = useResource("sports-catalogue", listSports);
  return (
    <>
      <PageHeader eyebrow="02 / FOLLOW" title="Explore sports">
        <Link className="button primary" to="/watch">
          Watch live sport
        </Link>
      </PageHeader>
      <ResourceState resource={resource}>
        <div className="three-columns">
          {resource.data?.sports.map((sport, index) => (
            <SportCard key={sport.key} number={index + 1} sport={sport} />
          ))}
        </div>
      </ResourceState>
      <section className="panel panel-pad space-above">
        <h2>Join in</h2>
        <div className="inline-links flush">
          <Link to="/map">Places to play</Link>
          <Link to="/local">Local sessions</Link>
          <Link to="/clubs">Clubs & groups</Link>
        </div>
      </section>
    </>
  );
}
