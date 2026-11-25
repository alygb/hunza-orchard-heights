import { STATUS, categoryName, pkr, shortDate } from "./lib";

export function StatusBadge({ status }) {
  const s = STATUS[status] ?? { label: status, tone: "grey" };
  return <span className={`adm-badge tone-${s.tone}`}>{s.label}</span>;
}

export function Stat({ label, value, hint, tone, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} className={`adm-stat ${tone ? `tone-${tone}` : ""}`} onClick={onClick}>
      <small>{label}</small>
      <strong>{value}</strong>
      {hint && <span>{hint}</span>}
    </Tag>
  );
}

/* A compact clickable booking row used in lists */
export function BookingLine({ b, onOpen, meta }) {
  return (
    <button type="button" className="adm-line" onClick={() => onOpen(b.id)}>
      <span className="adm-line-main">
        <strong>{b.guest_name}</strong>
        <small>
          {categoryName(b.room_id)}{b.rooms > 1 ? ` × ${b.rooms}` : ""}
          {b.room_numbers?.length ? ` · Room ${b.room_numbers.join(", ")}` : ""}
          {" · "}{shortDate(b.check_in)} → {shortDate(b.check_out)}
        </small>
      </span>
      <span className="adm-line-side">
        {meta ?? <StatusBadge status={b.status} />}
        <small>{pkr(b.total_pkr)}</small>
      </span>
    </button>
  );
}

export function Empty({ children }) {
  return <p className="adm-empty">{children}</p>;
}
