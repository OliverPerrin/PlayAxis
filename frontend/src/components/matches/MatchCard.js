import { Link } from "react-router-dom";
import { formatDate, formatTime } from "../../utils/dates";
import { RemoteImage } from "../ui";

function Score({ home_score, away_score }) {
  const isKnown = home_score != null && away_score != null;
  return (
    <div className="match-score">
      {isKnown ? `${home_score} : ${away_score}` : "vs"}
    </div>
  );
}

export default function MatchCard({ match }) {
  return (
    <article className="match-card">
      <div className="match-meta">
        <Link
          className="text-link"
          to={`/events/${match.id}`}
          state={{ event: match }}
        >
          {formatDate(match.start)} · {formatTime(match.start)}
        </Link>
        <span>
          {match.status || (match.completed ? "Finished" : "Scheduled")}
        </span>
      </div>
      {match.home_team ? (
        <div className="match-teams">
          <div className="team-name">
            <RemoteImage src={match.home_badge} />
            {match.home_team}
          </div>
          <Score {...match} />
          <div className="team-name">
            {match.away_team}
            <RemoteImage src={match.away_badge} />
          </div>
        </div>
      ) : (
        <h3>{match.name}</h3>
      )}
      <p className="source-note">
        {match.venue || match.league || "Venue to be confirmed"}
      </p>
    </article>
  );
}
