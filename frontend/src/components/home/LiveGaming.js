import { Link } from "react-router-dom";
import { getStreams } from "../../api";
import useResource from "../../hooks/useResource";
import { EmptyState, RemoteImage, ResourceState, SectionTitle } from "../ui";

const CATEGORIES = {
  VALORANT: "valorant",
  "League of Legends": "league-of-legends",
};

export default function LiveGaming() {
  const resource = useResource("home-gaming", () => getStreams("esports"));
  const streams = resource.data?.data || [];
  return (
    <section className="panel panel-pad">
      <SectionTitle title="Live gaming">
        <Link className="text-link" to="/watch?category=esports">
          View all
        </Link>
      </SectionTitle>
      <ResourceState resource={resource}>
        {streams.length ? (
          <div className="live-programme">
            {streams.slice(0, 3).map((stream) => (
              <Link
                key={stream.id}
                to={`/watch?category=${CATEGORIES[stream.game_name] || "counter-strike"}`}
              >
                <RemoteImage
                  className="live-thumbnail"
                  src={stream.thumbnail_url}
                />
                <span className="small muted">{stream.game_name}</span>
                <h3 title={stream.title}>{stream.title}</h3>
                <p>
                  {stream.user_name} · {stream.viewer_count.toLocaleString()}{" "}
                  watching
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="The next live session is on its way.">
            Explore live chess or browse gaming categories.
          </EmptyState>
        )}
      </ResourceState>
    </section>
  );
}
