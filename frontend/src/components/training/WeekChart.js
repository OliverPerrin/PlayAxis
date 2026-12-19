import { minutesByDay } from "../../utils/training";

// Keeps short days from looking like long ones in a quiet week.
const SMALLEST_SCALE = 30;

const weekday = (date, style) =>
  date.toLocaleDateString(undefined, { weekday: style });

export default function WeekChart({ workouts }) {
  const days = minutesByDay(workouts);
  const scale = Math.max(SMALLEST_SCALE, ...days.map((day) => day.minutes));
  const description = days
    .map(
      ({ date, minutes }) =>
        `${weekday(date, "long")}: ${Math.round(minutes)} minutes`,
    )
    .join(", ");
  return (
    <div className="chart-bars" role="img" aria-label={description}>
      {days.map(({ date, minutes }) => (
        <div className="chart-column" key={date.toDateString()}>
          <span>{Math.round(minutes)}</span>
          <div style={{ height: `${(minutes / scale) * 100}%` }} />
          <small>{weekday(date, "short")}</small>
        </div>
      ))}
    </div>
  );
}
