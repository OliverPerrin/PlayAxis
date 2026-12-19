import { safeURL } from "../../utils/links";
import { ExternalLink } from "../ui";

/** Twitch only plays inside pages whose host name it has been told. */
const twitchPlayer = (channel) =>
  `https://player.twitch.tv/?${new URLSearchParams({
    channel,
    parent: window.location.hostname,
    autoplay: false,
  })}`;

function describe({ user_name, viewer_count, rating }) {
  if (viewer_count != null)
    return `${user_name} · ${viewer_count.toLocaleString()} viewers`;
  return rating ? `${user_name} · Rating ${rating}` : user_name;
}

export default function BroadcastPlayer({ stream, isChess }) {
  const provider = isChess ? "Lichess" : "Twitch";
  return (
    <section className="panel space-below">
      <div className="panel-pad section-title flush">
        <div>
          <p className="eyebrow">
            {(!isChess && stream.game_name) || provider.toUpperCase()}
          </p>
          <h2>{stream.title}</h2>
          <p>{describe(stream)}</p>
        </div>
        <ExternalLink className="button secondary" href={safeURL(stream.url)}>
          Open on {provider}
        </ExternalLink>
      </div>
      <iframe
        title={`${stream.title} broadcast`}
        className={`stream-frame ${isChess ? "board" : ""}`}
        src={isChess ? stream.embed_url : twitchPlayer(stream.user_login)}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
      <p className="source-note panel-note">
        If your browser blocks the embedded player, use the provider link above.
      </p>
    </section>
  );
}
