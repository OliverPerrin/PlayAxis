import { LEAGUES } from "../utils/sports";

/** `emptyOption` is the option element shown when no league is chosen. */
export default function LeagueSelect({
  label = "Choose league",
  value,
  onChange,
  emptyOption,
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {emptyOption}
      {LEAGUES.map(({ key, name }) => (
        <option key={key} value={key}>
          {name}
        </option>
      ))}
    </select>
  );
}
