import { useEffect, useState } from "react";
import {
  EMPTY_CIRCLE,
  QIRAAT_OPTIONS,
  WEEK_DAYS,
  getLocalCircles,
  loadCircles,
  normalizeCircle,
  saveCircles,
  offDays,
  fmtClock,
  durationMinutes,
  fmtDuration,
} from "../../lib/circles.js";

const GLABEL = { female: "نساء", male: "رجال", mixed: "للجميع" };

export default function CirclesPanel({ toast, supervisors = [] }) {
  const [list, setList] = useState(() => getLocalCircles());
  const [form, setForm] = useState(EMPTY_CIRCLE);
  const [editId, setEditId] = useState("");
  const [extraQ, setExtraQ] = useState("");

  useEffect(() => { loadCircles().then(setList); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleIn = (k, v) => setForm((f) => ({
    ...f,
    [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v],
  }));

  async function commit(next, msg) {
    setList(next);
    try {
      const saved = await saveCircles(next);
      setList(saved);
      toast(msg);
    } catch (_) {
      toast(msg + " (محليًا — ستُرفع للخادم عند عودة الاتصال)");
    }
  }

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast("اكتب اسم الحلقة"); return; }
    if (!form.days.length) { toast("اختر يومًا واحدًا على الأقل"); return; }
    if (!form.from || !form.to) { toast("حدّد وقت البداية والنهاية"); return; }
    const entry = normalizeCircle({ ...form, id: editId || undefined });
    const next = editId ? list.map((c) => (c.id === editId ? entry : c)) : [...list, entry];
    commit(next, editId ? "تم تحديث الحلقة" : "تمت إضافة الحلقة");
    reset();
  }

  function reset() { setForm(EMPTY_CIRCLE); setEditId(""); setExtraQ(""); }

  function edit(c) {
    setEditId(c.id);
    setForm({ ...EMPTY_CIRCLE, ...c });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function remove(id) {
    if (!confirm("حذف هذه الحلقة من أوقات المقرأة؟")) return;
    commit(list.filter((c) => c.id !== id), "تم حذف الحلقة");
    if (editId === id) reset();
  }

  function toggleOpen(c) {
    commit(list.map((x) => (x.id === c.id ? { ...x, open: !x.open } : x)), c.open ? "أُغلق التسجيل في الحلقة" : "فُتح التسجيل في الحلقة");
  }

  function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next, "تم تغيير الترتيب");
  }

  function addExtraQ() {
    const q = extraQ.trim();
    if (!q) return;
    if (!form.qiraat.includes(q)) setForm((f) => ({ ...f, qiraat: [...f.qiraat, q] }));
    setExtraQ("");
  }

  const qOptions = [...QIRAAT_OPTIONS, ...form.qiraat.filter((q) => !QIRAAT_OPTIONS.includes(q))];
  const teachers = supervisors.filter((s) => s.name && (form.gender === "mixed" || !s.gender || s.gender === form.gender));
  const mins = durationMinutes(form);

  return (
    <section className="admin-panel active">
      <form className="admin-card" onSubmit={submit}>
        <h2>{editId ? "تعديل حلقة" : "أوقات المقرأة — إضافة حلقة"}</h2>
        <p className="muted">تظهر الحلقات كبطاقات في قسم «أوقات المقرأة» بالصفحة الرئيسية، وإذا كثرت تتحرّك كشريطٍ من اليسار إلى اليمين.</p>

        <div className="admin-form">
          <div className="field field--full"><label>اسم الحلقة</label><input type="text" value={form.name} onChange={set("name")} placeholder="مثال: حلقة المتقدمات 22" /></div>
          <div className="field"><label>الفئة</label>
            <select value={form.gender} onChange={set("gender")}>
              <option value="female">نساء</option>
              <option value="male">رجال</option>
              <option value="mixed">للجميع</option>
            </select>
          </div>
          <div className="field"><label>المعلّم/ة</label>
            <input type="text" list="circle-teachers" value={form.teacher} onChange={set("teacher")} placeholder="اختر أو اكتب الاسم" />
            <datalist id="circle-teachers">
              {teachers.map((s) => <option key={s.id || s.name} value={s.name} />)}
            </datalist>
          </div>
          <div className="field"><label>من الساعة</label><input type="time" value={form.from} onChange={set("from")} /></div>
          <div className="field"><label>إلى الساعة</label><input type="time" value={form.to} onChange={set("to")} /></div>
          {mins > 0 && (
            <p className="muted field--full" style={{ margin: 0 }}>
              {fmtClock(form.from)} إلى {fmtClock(form.to)} · المدة: {fmtDuration(mins)}
            </p>
          )}
          <div className="field field--full"><label>أيام الحلقة (غير المختارة تُعرض كأيام إجازة)</label>
            <div className="circles-admin__days">
              {WEEK_DAYS.map((d) => (
                <label key={d}><input type="checkbox" checked={form.days.includes(d)} onChange={() => toggleIn("days", d)} /> {d}</label>
              ))}
            </div>
          </div>
          <div className="field field--full"><label>القراءات ({form.qiraat.length})</label>
            <div className="circles-admin__qiraat">
              {qOptions.map((q) => (
                <label key={q}><input type="checkbox" checked={form.qiraat.includes(q)} onChange={() => toggleIn("qiraat", q)} /> {q}</label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input type="text" value={extraQ} onChange={(e) => setExtraQ(e.target.value)} placeholder="قراءة أخرى (مثال: الجمع الصغير)"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addExtraQ(); } }} />
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={addExtraQ}>إضافة</button>
            </div>
          </div>
          <div className="field field--full">
            <label style={{ display: "inline-flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={form.open} onChange={(e) => setForm((f) => ({ ...f, open: e.target.checked }))} />
              التسجيل متاح في هذه الحلقة
            </label>
          </div>
        </div>

        <div className="admin-actions" style={{ marginTop: 14, display: "flex", gap: 8 }}>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة الحلقة"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={reset}>إلغاء</button>}
        </div>
      </form>

      <div className="admin-card">
        <h2>الحلقات المنشورة ({list.length})</h2>
        {!list.length ? (
          <p className="schedule__empty">لا توجد حلقات بعد — أضف أول حلقة من النموذج أعلاه.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>الترتيب</th><th>الحلقة</th><th>الفئة</th><th>الموعد</th><th>الإجازة</th><th>القراءات</th><th>المعلّم</th><th>التسجيل</th><th></th></tr>
              </thead>
              <tbody>
                {list.map((c, i) => (
                  <tr key={c.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn--ghost btn--xs" disabled={i === 0} onClick={() => move(i, -1)} aria-label="أعلى">▲</button>
                      <button type="button" className="btn btn--ghost btn--xs" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="أسفل">▼</button>
                    </td>
                    <td><b>{c.name}</b></td>
                    <td>{GLABEL[c.gender]}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtClock(c.from)} – {fmtClock(c.to)}</td>
                    <td>{offDays(c).join(" - ") || "—"}</td>
                    <td>{c.qiraat.length}</td>
                    <td>{c.teacher || "—"}</td>
                    <td>
                      <button type="button" className={"btn btn--xs " + (c.open ? "btn--gold" : "btn--danger")} onClick={() => toggleOpen(c)}>
                        {c.open ? "متاح" : "غير متاح"}
                      </button>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn--gold btn--sm" onClick={() => edit(c)}>✎ تعديل</button>{" "}
                      <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(c.id)}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
