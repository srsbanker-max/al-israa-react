export default function ViewFileBtn({
  title = "عرض الملف",
  onClick,
  open = false,
  className = "",
}) {
  return (
    <button
      type="button"
      className={"view-file-btn" + (open ? " is-open" : "") + (className ? " " + className : "")}
      title={title}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2.5A2.5 2.5 0 1 0 12 9.5a2.5 2.5 0 0 0 0 5z"
        />
      </svg>
    </button>
  );
}

export function EditFileBtn({
  title = "تعديل الملف",
  onClick,
  open = false,
  className = "",
  disabled = false,
}) {
  return (
    <button
      type="button"
      className={"edit-file-btn" + (open ? " is-open" : "") + (className ? " " + className : "")}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onClick?.(e);
      }}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
        />
      </svg>
    </button>
  );
}

export function NameWithView({ name, title, onView, open = false, extra = null }) {
  return (
    <span className="name-with-view">
      <strong className="admin-td--name">{name || "—"}</strong>
      {typeof onView === "function" && (
        <ViewFileBtn title={title || `عرض ملف ${name || ""}`} onClick={onView} open={open} />
      )}
      {extra}
    </span>
  );
}
