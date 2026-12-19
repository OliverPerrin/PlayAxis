import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getClubs } from "../api";
import ClubForm from "../components/clubs/ClubForm";
import {
  EmptyPanel,
  PageHeader,
  ResourceState,
  SearchField,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import useResource from "../hooks/useResource";
import { signInPath } from "../utils/links";
import { ACTIVITIES } from "../utils/sports";
import { excerpt } from "../utils/text";

function ClubCard({ club }) {
  return (
    <article className="panel club-card">
      <p className="eyebrow">
        {club.sport} · {club.city}
      </p>
      <h2>{club.name}</h2>
      <p>{excerpt(club.description, 160)}</p>
      <div className="club-actions">
        <Link className="text-link" to={`/clubs/${club.id}`}>
          View group
        </Link>
        <span className="small muted">
          {club.members} members{club.joined ? " · Joined" : ""}
        </span>
      </div>
    </article>
  );
}

export default function ClubsPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const activity = ACTIVITIES.find((name) => name === params.get("activity"));
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const resource = useResource(`clubs:${query}:${activity}:${user?.id}`, () =>
    getClubs(query, activity),
  );
  const clubs = resource.data?.clubs || [];

  function search(event) {
    event.preventDefault();
    if (query === text.trim()) resource.reload();
    else setQuery(text.trim());
  }

  return (
    <>
      <PageHeader
        eyebrow="04 / CONNECT"
        title="Good company. Your kind of play."
        description="Find people to train, play or watch with. Or make a space for the people who haven’t found theirs yet."
      >
        {user ? (
          <button
            className="button primary"
            onClick={() => setAdding((current) => !current)}
          >
            {adding ? "Close form" : "Start a group"}
          </button>
        ) : (
          <Link
            className="button primary"
            to={signInPath(activity ? `/clubs?activity=${activity}` : "/clubs")}
          >
            Sign in to start a group
          </Link>
        )}
      </PageHeader>
      {activity && (
        <p className="source-note space-below">
          Showing {activity} groups.{" "}
          <Link className="text-link" to="/clubs">
            Browse all groups
          </Link>
        </p>
      )}
      {adding && user && <ClubForm defaultActivity={activity} />}
      <form className="toolbar" onSubmit={search}>
        <SearchField
          label="Find a group"
          placeholder="Search by name or city"
          value={text}
          onChange={setText}
        />
        <button className="button secondary">Find a group</button>
      </form>
      <ResourceState resource={resource}>
        {clubs.length ? (
          <div className="three-columns">
            {clubs.map((club) => (
              <ClubCard key={club.id} club={club} />
            ))}
          </div>
        ) : (
          <EmptyPanel title="There’s room for your kind of group.">
            {query
              ? "Try another city or a shorter name."
              : "No groups have been created here yet. Start one and invite people to join."}
          </EmptyPanel>
        )}
      </ResourceState>
    </>
  );
}
