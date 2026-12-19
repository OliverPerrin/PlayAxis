import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

export default function SearchField({ label, value, onChange, ...props }) {
  return (
    <div className="search-field">
      <MagnifyingGlassIcon />
      <input
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </div>
  );
}
