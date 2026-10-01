import Store from "../../lib/store.js";
import { TEACHER_RANKS, TEACHER_SPECIALTIES } from "../../lib/teacherMeta.js";

/** حقول تعيين الملف الوظيفي للمعلّم (دور، تخصص، درجة، برامج، …) */
export default function TeacherMetaFields({
  meta,
  onChange,
  gender = "male",
  idPrefix = "tm",
  compact = false,
}) {
  const set = (key, value) => onChange({ ...meta, [key]: value });
  const roles = Store.getTeacherRoles(gender);
  const programs = Store.PROGRAMS || [];
  const selected = Array.isArray(meta.programs) ? meta.programs : [];
  const allSelected = programs.length > 0 && programs.every((p) => selected.includes(p));

  function toggleProgram(p) {
    const cur = Array.isArray(meta.programs) ? meta.programs : [];
    const next = cur.includes(p) ? cur.filter((x) => x !== p) : cur.concat(p);
    set("programs", next);
  }

  function toggleAllPrograms() {
    set("programs", allSelected ? [] : programs.slice());
  }

  return (
    <div className={"admin-form" + (compact ? " teacher-meta--compact" : "")} style={compact ? { gap: 10 } : undefined}>
      <div className="field">
        <label htmlFor={idPrefix + "-role"}>الدور / المهمة</label>
        <select id={idPrefix + "-role"} value={meta.role || ""} onChange={(e) => set("role", e.target.value)} required>
          <option value="">— اختر الدور —</option>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          {meta.role && !roles.includes(meta.role) && <option value={meta.role}>{meta.role}</option>}
        </select>
      </div>
      <div className="field">
        <label htmlFor={idPrefix + "-specialty"}>التخصص</label>
        <select id={idPrefix + "-specialty"} value={meta.specialty || ""} onChange={(e) => set("specialty", e.target.value)} required>
          <option value="">— اختر التخصص —</option>
          {TEACHER_SPECIALTIES.map((r) => <option key={r} value={r}>{r}</option>)}
          {meta.specialty && !TEACHER_SPECIALTIES.includes(meta.specialty) && (
            <option value={meta.specialty}>{meta.specialty}</option>
          )}
        </select>
      </div>
      <div className="field">
        <label htmlFor={idPrefix + "-rank"}>الدرجة</label>
        <select id={idPrefix + "-rank"} value={meta.rank || ""} onChange={(e) => set("rank", e.target.value)} required>
          <option value="">— اختر الدرجة —</option>
          {TEACHER_RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
          {meta.rank && !TEACHER_RANKS.includes(meta.rank) && <option value={meta.rank}>{meta.rank}</option>}
        </select>
      </div>
      <div className="field">
        <label htmlFor={idPrefix + "-max"}>الحد الأقصى للطلاب (اختياري)</label>
        <input
          id={idPrefix + "-max"}
          type="number"
          min="0"
          placeholder="مثال: 20"
          value={meta.maxStudents ?? ""}
          onChange={(e) => set("maxStudents", e.target.value)}
        />
      </div>
      <div className="field field--full">
        <label>البرامج المسموح بتدريسها</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", marginTop: 6 }}>
          <label className="consent" style={{ margin: 0, gap: 6, fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAllPrograms}
            />
            <span>جميع البرامج</span>
          </label>
          {programs.map((p) => (
            <label key={p} className="consent" style={{ margin: 0, gap: 6 }}>
              <input
                type="checkbox"
                checked={selected.includes(p)}
                onChange={() => toggleProgram(p)}
              />
              <span>{p}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="field field--full">
        <label htmlFor={idPrefix + "-notes"}>ملاحظات إدارية (اختياري)</label>
        <textarea
          id={idPrefix + "-notes"}
          rows={2}
          placeholder="ملاحظات للمدير فقط…"
          value={meta.notes || ""}
          onChange={(e) => set("notes", e.target.value)}
        />
      </div>
      <div className="field field--full">
        <label className="consent" style={{ margin: 0 }}>
          <input
            type="checkbox"
            checked={meta.active !== false}
            onChange={(e) => set("active", e.target.checked)}
          />
          <span>حساب مفعّل (إلغاء التحديد = تجميد الحساب ومنع الدخول وتعيين الطلاب)</span>
        </label>
      </div>
    </div>
  );
}
