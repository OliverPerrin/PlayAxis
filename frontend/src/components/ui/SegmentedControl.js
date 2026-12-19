/** A row of mutually exclusive views. `options` are [value, label] pairs. */
export default function SegmentedControl({ options, value, onChange }) {
  return (
    <div className="segmented">
      {options.map(([option, label]) => (
        <button
          key={option}
          className={option === value ? "active" : ""}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
