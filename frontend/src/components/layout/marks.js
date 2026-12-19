/** Four surfaces divided by two axes: the mark is the whole idea in a square. */
export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <clipPath id="brand-mark-clip">
        <rect width="64" height="64" rx="15" />
      </clipPath>
      <g clipPath="url(#brand-mark-clip)">
        <path fill="var(--sun)" d="M0 0h32v32H0z" />
        <path fill="var(--court)" d="M32 0h32v32H32z" />
        <path fill="var(--orchid)" d="M0 32h32v32H0z" />
        <path fill="var(--clay)" d="M32 32h32v32H32z" />
        <path stroke="#fff" strokeWidth="4" d="M32 0v64M0 32h64" />
        <circle
          cx="32"
          cy="32"
          r="12"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}

/** The home marker is a centre circle: where every game starts. */
export function CentreMark() {
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <circle cx="13" cy="13" r="6.5" />
      <path d="M13 1v24" />
    </svg>
  );
}
