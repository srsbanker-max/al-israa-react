import Store from "../../lib/store.js";
import { userHasCustomOverrides } from "../../lib/permissions.js";
import { PersonFileFacts } from "./PersonFileFacts.jsx";

const GLABEL = { male: "ذكر", female: "أنثى" };

export function fmtDeputyDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  } catch (_) {
    return iso;
  }
}

export function deputyFactItems(d) {
  if (!d) return [];
  return [
    ["المسمّى / الصفة", d.title || "نائب المشرف العام"],
    ["الجنس", GLABEL[d.gender] || "—"],
    ["البريد الإلكتروني", d.email],
    ["اسم المستخدم", d.username],
    ["الهاتف", d.phone],
    ["المدينة", d.city],
    ["الدولة", d.country],
    ["حالة الحساب", d.active === false ? "موقوف" : "نشط"],
    ["تاريخ الإنشاء", d.createdAt ? fmtDeputyDate(d.createdAt) : ""],
    ["آخر تحديث", d.updatedAt ? fmtDeputyDate(d.updatedAt) : ""],
  ];
}

export default function DeputyFileCard({
  deputy,
  canEditPhoto = false,
  onAvatar,
  headingId = "deputy-file",
}) {
  if (!deputy) return null;
  const av = Store.getAvatar(deputy.id);
  const custom = userHasCustomOverrides(deputy);
  const duties = String(deputy.responsibilities || "")
    .split(/[\n،,|]/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="admin-card" id={headingId}>
      <div className="stu-head">
        <div className="stu-avatar">
          {av ? <img src={av} alt={deputy.name} /> : <span>{(deputy.name || "؟").trim().charAt(0)}</span>}
          {canEditPhoto && typeof onAvatar === "function" && (
            <label className="stu-avatar__edit" title="تغيير الصورة">
              📷<input type="file" accept="image/*" hidden onChange={(e) => onAvatar(deputy.id, e)} />
            </label>
          )}
        </div>
        <div className="stu-head__info">
          <h2>
            {deputy.name}{" "}
            <span className={"status-pill " + (deputy.active === false ? "status-new" : "status-done")}>
              {deputy.active === false ? "موقوف" : "نشط"}
            </span>
          </h2>
          <p className="muted">
            {deputy.title || "نائب المشرف العام"}
            {GLABEL[deputy.gender] ? ` · ${GLABEL[deputy.gender]}` : ""}
            {custom ? " · ★ صلاحيات مخصّصة" : ""}
          </p>
          <p className="muted">
            {deputy.email || "بدون بريد"}
            {deputy.phone ? ` · ${deputy.phone}` : ""}
          </p>
        </div>
      </div>

      <h3 className="stu-file__h">بيانات الملف</h3>
      <PersonFileFacts items={deputyFactItems(deputy)} />

      <h3 className="stu-file__h">نطاق المسؤوليات</h3>
      {duties.length ? (
        <div className="tch-chips">
          {duties.map((p) => <span key={p} className="tch-chip">{p}</span>)}
        </div>
      ) : (
        <p className="muted">لم تُحدَّد المسؤوليات بعد.</p>
      )}

      {deputy.notes ? (
        <>
          <h3 className="stu-file__h">ملاحظات إدارية</h3>
          <p style={{ margin: 0, lineHeight: 1.9 }}>{deputy.notes}</p>
        </>
      ) : null}
    </div>
  );
}
