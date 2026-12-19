import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getStreams } from "../api";
import {
  EmptyPanel,
  PageHeader,
  ResourceState,
  SegmentedControl,
  SourceNote,
} from "../components/ui";
import BroadcastCard from "../components/watch/BroadcastCard";
import BroadcastPlayer from "../components/watch/BroadcastPlayer";
import useResource from "../hooks/useResource";
import { prefersReducedMotion } from "../utils/browser";

const TABS = [
  ["sports", "Sport"],
  ["esports", "Gaming & esports"],
  ["chess", "Live chess"],
];
const GAMES = [
  ["esports", "All supported games"],
  ["counter-strike", "Counter-Strike"],
  ["league-of-legends", "League of Legends"],
  ["valorant", "VALORANT"],
];

const scrollToPlayer = () =>
  window.scrollTo({
    top: 200,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });

export default function WatchPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "sports";
  const isGaming = GAMES.some(([game]) => game === category);
  const isChess = category === "chess";
  const [selectedId, setSelectedId] = useState(null);
  const resource = useResource(`watch:${category}`, () => getStreams(category));
  const streams = resource.data?.data || [];
  // Chess boards are light enough to show one straight away.
  const selected =
    streams.find(({ id }) => id === selectedId) ||
    (isChess ? streams[0] : undefined);

  function changeCategory(next) {
    setSelectedId(null);
    setParams({ category: next });
  }

  return (
    <>
      <PageHeader eyebrow="02 / FOLLOW" title="Live now">
        <button className="button secondary" onClick={resource.reload}>
          Refresh broadcasts
        </button>
      </PageHeader>
      <SegmentedControl
        options={TABS}
        value={isGaming ? "esports" : category}
        onChange={changeCategory}
      />
      {isGaming && (
        <div className="toolbar">
          <label>
            Choose a game
            <select
              value={category}
              onChange={(event) => changeCategory(event.target.value)}
            >
              {GAMES.map(([game, name]) => (
                <option key={game} value={game}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <ResourceState resource={resource}>
        {selected && <BroadcastPlayer stream={selected} isChess={isChess} />}
        {streams.length ? (
          <div className="stream-grid">
            {streams.map((stream) => (
              <BroadcastCard
                key={stream.id}
                stream={stream}
                isChess={isChess}
                isSelected={stream.id === selected?.id}
                onSelect={() => {
                  setSelectedId(stream.id);
                  scrollToPlayer();
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyPanel title="No broadcasts in this category right now.">
            Try another category or refresh in a moment.
          </EmptyPanel>
        )}
      </ResourceState>
      <SourceNote data={resource.data} />
      <p className="source-note">
        Broadcasts are supplied by Twitch and Lichess. Availability and
        broadcast rights depend on the creator and your location.
      </p>
    </>
  );
}
