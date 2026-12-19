export default function Metric({ label, value, unit, caption }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
        {unit && <small>{unit}</small>}
      </div>
      {caption && <p>{caption}</p>}
    </div>
  );
}
