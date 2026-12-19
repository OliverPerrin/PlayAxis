import { safeURL } from "../../utils/links";
import { ExternalLink, RemoteImage } from "../ui";

export default function BroadcastCard({
  stream,
  isChess,
  isSelected,
  onSelect,
}) {
  const { title, user_name, viewer_count, rating } = stream;
  return (
    <article className="panel broadcast-card">
      <RemoteImage src={stream.thumbnail_url} />
      <div className="broadcast-info">
        <p className="eyebrow">{stream.game_name || title}</p>
        <h3 title={title}>{isChess ? user_name : title}</h3>
        <p>
          {isChess
            ? `Featured game${rating ? ` · Rating ${rating}` : ""}`
            : `${user_name} · ${viewer_count.toLocaleString()} viewers`}
        </p>
        <div className="broadcast-actions">
          <button className="text-button" onClick={onSelect}>
            {isSelected ? "Selected broadcast" : "Watch here"}
          </button>
          <ExternalLink href={safeURL(stream.url)}>Provider page</ExternalLink>
        </div>
      </div>
    </article>
  );
}
