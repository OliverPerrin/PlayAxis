import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { formatDate } from "../../utils/dates";
import { formatPace } from "../../utils/training";
import { formatDistance } from "../../utils/units";
import { ConfirmButton } from "../ui";

export default function TrainingLog({ workouts, onDelete }) {
  const { units } = usePreferences().preferences;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Activity</th>
            <th>Date</th>
            <th>Duration</th>
            <th>Distance</th>
            <th>Pace</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {workouts.map((workout) => (
            <tr key={workout.id}>
              <td>
                <p className="activity-title">{workout.sport}</p>
                {workout.notes && (
                  <p className="activity-notes">{workout.notes}</p>
                )}
              </td>
              <td>{formatDate(workout.started_at, { year: "numeric" })}</td>
              <td>{Math.round(workout.duration_sec / 60)} min</td>
              <td>{formatDistance(workout.distance_m, units)}</td>
              <td>{formatPace(workout, units)}</td>
              <td>
                <div className="table-actions">
                  <Link
                    className="text-link"
                    to={`/log-workout?edit=${workout.id}`}
                  >
                    Edit
                  </Link>
                  <ConfirmButton
                    label="Delete"
                    onConfirm={() => onDelete(workout)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
