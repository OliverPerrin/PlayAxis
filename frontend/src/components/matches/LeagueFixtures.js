import { useState } from "react";
import { getSportsEvents } from "../../api";
import useResource from "../../hooks/useResource";
import { EmptyPanel, ResourceState, SegmentedControl, SourceNote } from "../ui";
import MatchCard from "./MatchCard";

const PAGE_SIZE = 20;
const PERIODS = [
  ["all", "All fixtures"],
  ["upcoming", "Upcoming"],
  ["recent", "Recent results"],
];

export default function LeagueFixtures({ league }) {
  const resource = useResource(`matches:${league}`, () =>
    getSportsEvents(league),
  );
  const [period, setPeriod] = useState("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const { upcoming = [], recent = [] } = resource.data || {};
  const matches = { all: [...upcoming, ...recent], upcoming, recent }[period];

  return (
    <>
      <SegmentedControl
        options={PERIODS}
        value={period}
        onChange={(next) => {
          setPeriod(next);
          setVisible(PAGE_SIZE);
        }}
      />
      <ResourceState resource={resource}>
        {matches.length ? (
          <section className="panel">
            {matches.slice(0, visible).map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
            {matches.length > visible && (
              <div className="panel-pad">
                <button
                  className="button secondary"
                  onClick={() => setVisible((count) => count + PAGE_SIZE)}
                >
                  Show more fixtures ({matches.length - visible} remaining)
                </button>
              </div>
            )}
          </section>
        ) : (
          <EmptyPanel title="No fixtures in this view">
            Try recent results or another league.
          </EmptyPanel>
        )}
      </ResourceState>
      <SourceNote data={resource.data} />
    </>
  );
}
