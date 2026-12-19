import { formatTime } from "../../utils/dates";

/** Credits the provider of `data` and says what its feed covers. */
export default function SourceNote({ data }) {
  return (
    <p className="source-note">
      {data?.source && <>Data from {data.source}. </>}
      {data?.coverage}
      {data?.updated_at && <> Loaded {formatTime(data.updated_at)}.</>}
    </p>
  );
}
