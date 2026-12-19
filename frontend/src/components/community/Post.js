import { useState } from "react";
import { Link } from "react-router-dom";
import { ChatBubbleLeftIcon, HeartIcon } from "@heroicons/react/24/outline";
import { commentOnPost, deletePost, likePost } from "../../api";
import { useAuth } from "../../contexts/AuthContext";
import useAction from "../../hooks/useAction";
import { formatDate, formatTime } from "../../utils/dates";
import { signInPath } from "../../utils/links";
import { initials } from "../../utils/text";
import { ActionError, ConfirmButton } from "../ui";

function Comments({ comments, disabled, onComment }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  return (
    <div className="comment-list">
      {comments.map(({ id, author, content }) => (
        <div key={id} className="comment">
          <strong>{author}</strong>
          <p>{content}</p>
        </div>
      ))}
      {!comments.length && (
        <p className="small muted">Start the conversation.</p>
      )}
      {user && (
        <form
          className="comment-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (await onComment(text.trim())) setText("");
          }}
        >
          <input
            aria-label="Write a comment"
            placeholder="Add a comment"
            maxLength={1000}
            required
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button
            className="button secondary"
            disabled={disabled || !text.trim()}
          >
            Post
          </button>
        </form>
      )}
    </div>
  );
}

/** `disabled` holds back actions while the feed is out of date. */
export default function Post({ post, disabled, onChanged }) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const { busy, error, run } = useAction();
  const isLocked = busy || disabled;
  const change = (request) =>
    run(async () => {
      await request();
      onChanged();
    });

  return (
    <article className="panel community-post">
      <div className="post-head">
        <div className="avatar">{initials(post.author)}</div>
        <div className="post-author">
          <h3>{post.author}</h3>
          <p>
            {formatDate(post.created_at)} · {formatTime(post.created_at)} ·{" "}
            {post.sport}
          </p>
        </div>
        {post.own && (
          <ConfirmButton
            label="Delete"
            disabled={isLocked}
            onConfirm={() => change(() => deletePost(post.id))}
          />
        )}
      </div>
      <p className="post-body">{post.content}</p>
      <div className="post-actions">
        {user ? (
          <button
            className={post.liked ? "selected" : ""}
            aria-pressed={post.liked}
            disabled={isLocked}
            onClick={() => change(() => likePost(post.id))}
          >
            <HeartIcon />
            {post.likes} {post.likes === 1 ? "like" : "likes"}
          </button>
        ) : (
          <Link className="text-link" to={signInPath("/community")}>
            Sign in to react
          </Link>
        )}
        <button
          aria-expanded={showComments}
          onClick={() => setShowComments((current) => !current)}
        >
          <ChatBubbleLeftIcon />
          {post.comments.length} comments
        </button>
      </div>
      {showComments && (
        <Comments
          comments={post.comments}
          disabled={isLocked}
          onComment={(text) => change(() => commentOnPost(post.id, text))}
        />
      )}
      <ActionError message={error} />
    </article>
  );
}
