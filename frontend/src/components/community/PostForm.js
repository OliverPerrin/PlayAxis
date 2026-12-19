import { useState } from "react";
import { createPost } from "../../api";
import useAction from "../../hooks/useAction";
import { ACTIVITIES } from "../../utils/sports";
import { ActionError } from "../ui";

export default function PostForm({ onPosted }) {
  const [content, setContent] = useState("");
  const [sport, setSport] = useState("general");
  const { busy, error, run } = useAction();

  function submit(event) {
    event.preventDefault();
    run(async () => {
      await createPost({ content: content.trim(), sport });
      setContent("");
      onPosted();
    });
  }

  return (
    <form className="panel panel-pad post-form" onSubmit={submit}>
      <label>
        What’s moving you today?
        <textarea
          rows={3}
          maxLength={2000}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="A new route, a good session, an open invitation…"
          required
        />
      </label>
      <div className="form-actions spread">
        <select
          aria-label="Post sport"
          value={sport}
          onChange={(event) => setSport(event.target.value)}
        >
          <option value="general">General</option>
          {ACTIVITIES.map((activity) => (
            <option key={activity}>{activity}</option>
          ))}
        </select>
        <button className="button primary" disabled={busy || !content.trim()}>
          {busy ? "Posting…" : "Share with the community"}
        </button>
      </div>
      <ActionError message={error} />
      <p className="source-note">
        Posts are public. Keep personal contact details out of your post.
      </p>
    </form>
  );
}
