/** A link that leaves PlayAxis, in a new tab. */
export default function ExternalLink({ children, ...props }) {
  return (
    <a className="text-link" target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}
