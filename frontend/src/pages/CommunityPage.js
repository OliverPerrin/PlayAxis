import { useState } from "react";
import { Link } from "react-router-dom";
import { getCommunity } from "../api";
import Post from "../components/community/Post";
import PostForm from "../components/community/PostForm";
import { EmptyPanel, PageHeader, ResourceState } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import useResource from "../hooks/useResource";
import { signInPath } from "../utils/links";

function JoinInvitation() {
  return (
    <section className="panel panel-pad">
      <h3>A good conversation starts with you.</h3>
      <p className="muted small space-below">
        Join in to share an update or react to someone’s progress.
      </p>
      <Link className="button primary" to={signInPath("/community")}>
        Join the conversation
      </Link>
    </section>
  );
}

export default function CommunityPage() {
  const { user } = useAuth();
  const [pages, setPages] = useState(1);
  const resource = useResource(`community:${user?.id || "guest"}`, () =>
    getCommunity(pages),
  );
  const { posts = [], has_more: hasMore } = resource.data || {};
  const refresh = () => resource.reload({ invalidate: false });

  return (
    <>
      <PageHeader
        eyebrow="Better, together"
        title="The community"
        description="Share a small win, find a training partner, or tell us about a great place to play."
      />
      <div className="feed-layout">
        <div className="page-stack">
          {user ? <PostForm onPosted={refresh} /> : <JoinInvitation />}
          <ResourceState resource={resource}>
            {posts.map((post) => (
              <Post
                key={post.id}
                post={post}
                disabled={resource.loading || !!resource.error}
                onChanged={refresh}
              />
            ))}
            {!posts.length && (
              <EmptyPanel title="Be the first to say hello">
                This is a new conversation. Share a route you love or a session
                you’re proud of.
              </EmptyPanel>
            )}
          </ResourceState>
          {hasMore && (
            <button
              className="button secondary"
              disabled={resource.loading}
              onClick={() => {
                setPages((current) => current + 1);
                refresh();
              }}
            >
              {resource.loading ? "Loading…" : "Load older posts"}
            </button>
          )}
        </div>
        <aside className="training-note align-start">
          <p className="eyebrow">Everyone belongs</p>
          <h3>Good sport starts here.</h3>
          <p>
            Celebrate effort at every level. Be kind, keep it relevant, and
            respect each other’s privacy.
          </p>
          <Link className="text-link" to="/contact">
            Report a concern
          </Link>
        </aside>
      </div>
    </>
  );
}
