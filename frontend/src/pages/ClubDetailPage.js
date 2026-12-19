import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteClub, getClub, toggleClubMembership } from "../api";
import EventCard from "../components/events/EventCard";
import {
  ActionError,
  ConfirmButton,
  EmptyState,
  PageHeader,
  ResourceState,
} from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import useAction from "../hooks/useAction";
import useResource from "../hooks/useResource";
import { signInPath } from "../utils/links";

function MembershipButton({ club, busy, onToggle }) {
  const { user } = useAuth();
  if (!user)
    return (
      <Link className="button primary" to={signInPath(`/clubs/${club.id}`)}>
        Sign in to join
      </Link>
    );
  if (club.owned)
    return <p className="small muted">You organise this group.</p>;
  const label = club.joined ? "Leave group" : "Join group";
  return (
    <button
      className={`button ${club.joined ? "secondary" : "primary"}`}
      disabled={busy}
      onClick={onToggle}
    >
      {busy ? "Updating…" : label}
    </button>
  );
}

function Membership({ club, onChanged }) {
  const navigate = useNavigate();
  const { busy, error, run } = useAction();
  return (
    <aside className="panel panel-pad align-start">
      <h2>{club.joined ? "You’re part of it." : "Find your people."}</h2>
      <p className="source-note space-below">
        {club.joined
          ? "Your display name is visible to other members."
          : "Joining makes your display name visible to other members."}
      </p>
      <MembershipButton
        club={club}
        busy={busy}
        onToggle={() =>
          run(async () => {
            await toggleClubMembership(club.id);
            onChanged();
          })
        }
      />
      {club.member_names && (
        <>
          <div className="divider" />
          <h3>Members</h3>
          <p className="source-note">{club.member_names.join(", ")}</p>
        </>
      )}
      {club.owned && (
        <>
          <div className="divider" />
          <ConfirmButton
            label="Delete group"
            keepLabel="Keep group"
            disabled={busy}
            onConfirm={() =>
              run(async () => {
                await deleteClub(club.id);
                navigate("/clubs");
              })
            }
          >
            <p className="source-note">
              The group and its membership list will be removed. Its sessions
              will remain as independent plans.
            </p>
          </ConfirmButton>
        </>
      )}
      <ActionError message={error} />
    </aside>
  );
}

function ClubDetails({ club, onChanged }) {
  const members = `${club.members} ${club.members === 1 ? "member" : "members"}`;
  const sessions = club.sessions || [];
  return (
    <>
      <PageHeader
        eyebrow={`04 / CONNECT · ${club.sport}`}
        title={club.name}
        description={`${club.city} · ${members}`}
      >
        {club.joined && (
          <Link className="button primary" to={`/sessions/new?club=${club.id}`}>
            Organise a session
          </Link>
        )}
      </PageHeader>
      <div className="detail-layout">
        <div className="page-stack">
          <section className="panel panel-pad">
            <h2>About the group</h2>
            <p className="long-text">{club.description}</p>
          </section>
          <section className="panel panel-pad">
            <h2>Next sessions</h2>
            <div className="space-above">
              {sessions.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
              {!sessions.length && (
                <EmptyState title="The next plan starts with you.">
                  Join the group and organise a session that works for you.
                </EmptyState>
              )}
            </div>
          </section>
        </div>
        <Membership club={club} onChanged={onChanged} />
      </div>
    </>
  );
}

export default function ClubDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const resource = useResource(`club:${id}:${user?.id}`, () => getClub(id));
  return (
    <>
      <Link className="text-link back-link" to="/clubs">
        All clubs & groups
      </Link>
      <ResourceState resource={resource}>
        {resource.data && (
          <ClubDetails
            club={resource.data}
            onChanged={() => resource.reload({ invalidate: false })}
          />
        )}
      </ResourceState>
    </>
  );
}
