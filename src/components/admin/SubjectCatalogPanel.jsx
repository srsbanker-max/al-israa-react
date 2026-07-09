import { useState } from "react";
import Store from "../../lib/store.js";
import { DEFAULT_SUBJECTS } from "../../lib/subjects.js";

export default function SubjectCatalogPanel({ toast }) {
  const [items, setItems] = useState(() => Store.getSubjects());
  const [form, setForm] = useState({ icon: "📚", ar: "", en: "" });

  function save() {
    Store.saveSubjects(items);
    toast("تم حفظ قائمة المواد والدورات");
  }

  function add(e) {
    e.preventDefault();
    const ar = form.ar.trim();
    if (!ar) { toast("اكتب اسم المادة بالعربية"); return; }
    const id = "sub_" + Date.now();
    setItems((list) => [...list, { id, icon: form.icon.trim() || "📚", ar, en: form.en.trim() }]);
    setForm({ icon: "📚", ar: "", en: "" });
    toast("أُضيفت المادة — اضغط «حفظ القائمة»");
  }

  function remove(id) {
    if (!confirm("حذف هذه المادة من القائمة؟ (لن تُحذف الدرجات المحفوظة سابقًا)")) return;
    setItems((list) => list.filter((s) => s.id !== id));
  }

  function reset() {
    if (!confirm("استعادة المواد الافتراضية؟")) return;
    Store.resetSubjects();
    setItems(Store.getSubjects());
    toast("تمت الاستعادة");
  }

  return (
    <div className="admin-card">
      <h2>المواد والدورات</h2>
      <p className="muted">حدّد المواد التي يُدخل المعلّمون والإدارة درجاتها ونسب إنجازها (التجويد، الدروس، …).</p>
      <form className="admin-form" onSubmit={add} style={{ marginBottom: 16 }}>
        <div className="field"><label>أيقونة</label><input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="📚" /></div>
        <div className="field"><label>الاسم (عربي)</label><input value={form.ar} onChange={(e) => setForm({ ...form, ar: e.target.value })} placeholder="مثال: التفسير" required /></div>
        <div className="field"><label>English (optional)</label><input value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} placeholder="Tafsir" /></div>
        <button type="submit" className="btn btn--gold-outline btn--sm">إضافة مادة</button>
      </form>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>☆</th><th>المادة</th><th></th></tr></thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td>{s.icon || "📚"}</td>
                <td><strong>{s.ar}</strong>{s.en ? <span className="muted"> · {s.en}</span> : null}</td>
                <td><button type="button" className="icon-btn" onClick={() => remove(s.id)} title="حذف">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="admin-form__actions" style={{ marginTop: 14 }}>
        <button type="button" className="btn btn--gold btn--sm" onClick={save}>حفظ القائمة</button>
        <button type="button" className="btn btn--gold-outline btn--sm" onClick={reset}>استعادة الافتراضي</button>
      </div>
      <p className="muted" style={{ fontSize: ".82rem", marginTop: 10 }}>الافتراضي: {DEFAULT_SUBJECTS.map((s) => s.ar).join("، ")}</p>
    </div>
  );
}
