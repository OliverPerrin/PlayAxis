import { useState } from "react";
import BenchmarkComparison from "../components/compare/BenchmarkComparison";
import SessionComparison from "../components/compare/SessionComparison";
import { AuthGate, PageHeader, SegmentedControl } from "../components/ui";

const TABS = [
  ["sessions", "Your sessions"],
  ["benchmarks", "Race benchmarks"],
];

export default function ComparePage() {
  const [tab, setTab] = useState("sessions");
  return (
    <>
      <PageHeader
        eyebrow="Find your perspective"
        title="Compare your effort"
        description="Look back at your own sessions, or compare a run, swim or one-hour ride with a remarkable performance."
      />
      <SegmentedControl options={TABS} value={tab} onChange={setTab} />
      {tab === "sessions" ? (
        <AuthGate>
          <SessionComparison />
        </AuthGate>
      ) : (
        <BenchmarkComparison />
      )}
    </>
  );
}
