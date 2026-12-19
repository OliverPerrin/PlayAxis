import { useState } from "react";
import { PageHeader } from "../components/ui";

const ADDRESS = "oliver.t.perrin@gmail.com";

const mailto = ({ subject, body }) =>
  `mailto:${ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function readDraft(form) {
  return {
    subject: `PlayAxis: ${form.get("subject")}`,
    body: `From: ${form.get("name")} <${form.get("email")}>\n\n${form.get("message")}`,
  };
}

function Draft({ draft }) {
  const [feedback, setFeedback] = useState(
    "Your draft is ready. Open your email app to review and send it.",
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
      setFeedback(`Draft copied. Paste it into an email to ${ADDRESS}.`);
    } catch {
      setFeedback(
        "You can copy your message from the form and email it directly.",
      );
    }
  }

  return (
    <div className="notice">
      <div>
        <p role="status">{feedback}</p>
        <div className="form-actions">
          <a className="button secondary" href={mailto(draft)}>
            Open email app
          </a>
          <button type="button" className="text-button" onClick={copy}>
            Copy draft
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  const [draft, setDraft] = useState(null);

  function prepare(event) {
    event.preventDefault();
    setDraft(readDraft(new FormData(event.currentTarget)));
  }

  return (
    <>
      <PageHeader
        eyebrow="We’re listening"
        title="Let’s talk"
        description="Found a problem, have an idea, or need a hand with your account?"
      />
      <div className="detail-layout">
        <form
          className="panel panel-pad"
          onSubmit={prepare}
          onChange={() => setDraft(null)}
        >
          <div className="form-grid">
            <label>
              Your name
              <input name="name" autoComplete="name" required maxLength={100} />
            </label>
            <label>
              Email address
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label className="full">
              Subject
              <select name="subject">
                <option>Something isn’t working</option>
                <option>Account or privacy help</option>
                <option>A suggestion</option>
                <option>Community concern</option>
              </select>
            </label>
            <label className="full">
              Your message
              <textarea
                name="message"
                rows={6}
                minLength={5}
                maxLength={3000}
                required
              />
            </label>
          </div>
          <button className="button primary space-above">Prepare email</button>
          {draft && <Draft draft={draft} />}
          <p className="source-note">
            This form prepares a draft. The message is sent only when you send
            it from your email app.
          </p>
        </form>
        <aside className="panel panel-pad align-start">
          <h3>Prefer to write directly?</h3>
          <p className="source-note space-below">
            Include the page and what happened so we can take a closer look.
          </p>
          <a className="text-link" href={`mailto:${ADDRESS}`}>
            {ADDRESS}
          </a>
        </aside>
      </div>
    </>
  );
}
