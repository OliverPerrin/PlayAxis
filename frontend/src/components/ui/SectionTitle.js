/** A heading, with room for a note below it and a link or control beside it. */
export default function SectionTitle({ title, note, children }) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {note && <p className="small muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}
