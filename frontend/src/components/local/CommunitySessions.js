import { useState } from "react";
import { Link } from "react-router-dom";
import SessionCard from "../events/SessionCard";
import { EmptyPanel, ResourceState, SectionTitle } from "../ui";

const PAGE_SIZE = 6;

export default function CommunitySessions({ sessions, resource }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  return (
    <section className="space-below">
      <SectionTitle title="Community sessions">
        <button className="text-button" onClick={resource.reload}>
          Refresh
        </button>
      </SectionTitle>
      <ResourceState resource={resource}>
        {sessions.length ? (
          <div className="session-grid">
            {sessions.slice(0, visible).map((event) => (
              <SessionCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <EmptyPanel
            title="Make the first plan."
            action={
              <Link className="button primary" to="/sessions/new">
                Start a local session
              </Link>
            }
          >
            No sessions match these filters yet.
          </EmptyPanel>
        )}
      </ResourceState>
      {sessions.length > visible && (
        <button
          className="button secondary space-above"
          onClick={() => setVisible((count) => count + PAGE_SIZE)}
        >
          Show more sessions
        </button>
      )}
    </section>
  );
}
