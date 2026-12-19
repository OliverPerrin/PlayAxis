import { Link, useNavigate } from "react-router-dom";
import { cancelSession, toggleSessionRsvp } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import useAction from "../../hooks/useAction";
import { signInPath } from "../../utils/links";
import { ActionError, ConfirmButton } from "../ui";

function HostControls({ session, busy, run }) {
  const navigate = useNavigate();
  const { saved, toggleSaved } = usePreferences();
  return (
    <>
      <p className="small muted">You’re organising this session.</p>
      <ConfirmButton
        label="Cancel this session"
        confirmLabel="Confirm cancellation"
        keepLabel="Keep session"
        disabled={busy}
        onConfirm={() =>
          run(async () => {
            await cancelSession(session.session_id);
            if (saved.some(({ id }) => id === session.id)) toggleSaved(session);
            navigate("/local");
          })
        }
      />
    </>
  );
}

/**
 * Joining, leaving or cancelling a community session. `session` may come from
 * a link or a saved copy; only `resource` knows this person's part in it.
 */
export default function SessionRsvp({ session, resource }) {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const { joined, owned } = resource.data || {};
  const isUnconfirmed = resource.loading || resource.error || !resource.data;
  const hasStarted = new Date(session.start) < new Date();

  return (
    <section className="session-rsvp">
      <h3>
        {session.attendees} going · Hosted by {session.host}
      </h3>
      {session.club_id && (
        <Link className="text-link" to={`/clubs/${session.club_id}`}>
          View the group
        </Link>
      )}
      <div className="space-above">
        {!user ? (
          <Link
            className="button primary"
            to={signInPath(`/events/${session.id}`)}
          >
            Sign in to join
          </Link>
        ) : owned ? (
          <HostControls session={session} busy={busy} run={run} />
        ) : (
          <button
            className="button primary"
            disabled={busy || isUnconfirmed || hasStarted}
            onClick={() =>
              run(async () => {
                await toggleSessionRsvp(session.session_id);
                resource.reload({ invalidate: false });
              })
            }
          >
            {busy
              ? "Updating…"
              : joined
                ? "Leave this session"
                : "Join this session"}
          </button>
        )}
      </div>
      {user && joined && (
        <p className="source-note">This session appears in your saved plans.</p>
      )}
      <ActionError message={error} />
    </section>
  );
}
