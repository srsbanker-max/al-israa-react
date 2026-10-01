export function PersonFileFacts({ items = [] }) {
  return (
    <div className="tch-facts">
      {items.map(([label, value]) => (
        <div key={label} className="tch-facts__item">
          <span>{label}</span>
          <b>{value || "—"}</b>
        </div>
      ))}
    </div>
  );
}
