import { useRef, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove, apiWipe } from "../../lib/persist.js";
import { uploadFile } from "../../lib/upload.js";

const CATS = ["تدبّر", "حفظ", "تجويد", "تربية", "همّة", "إجازة", "عام"];

/* لوحة إدارة المدوّنة — يستخدمها مدير المقرأة (كل المقالات) والمشرف (مقالاته فقط) */
export default function BlogPanel({ posts, reload, toast, defaultAuthor = "إدارة المقرأة", ownerOnly = false }) {
  const empty = { title: "", cat: "عام", author: defaultAuthor, date: "", image: "", body: "" };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const list = ownerOnly ? (posts || []).filter((p) => (p.author || "") === defaultAuthor) : (posts || []);

  async function onImage(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) { toast("حجم الصورة كبير — استخدم صورة أصغر من 2.5MB"); return; }
    try {
      const up = await uploadFile(file, "blog");
      setForm((f) => ({ ...f, image: up.url }));
    } catch (err) {
      toast((err && err.message) || "تعذّر رفع الصورة");
    }
  }
  function clearImage() { setForm((f) => ({ ...f, image: "" })); if (fileRef.current) fileRef.current.value = ""; }

  function submit(e) {
    e.preventDefault();
    const entry = {
      title: form.title.trim(), cat: form.cat, author: (ownerOnly ? defaultAuthor : form.author.trim()) || defaultAuthor,
      date: form.date.trim(), image: form.image || "", body: form.body.trim(),
    };
    if (!entry.title || !entry.body) { toast("اكتب عنوان المقال ونصّه"); return; }
    if (editId) {
      persistLocal(() => Store.updateBlog(editId, entry), () => apiPatch("blog", editId, entry));
      toast("تم تحديث المقال");
    } else {
      const withId = { ...entry, id: "b" + Date.now() };
      persistLocal(() => Store.addBlog(withId), () => apiAdd("blog", withId));
      toast("تم نشر المقال في المدوّنة");
    }
    reset();
    reload();
  }
  function edit(p) {
    setEditId(p.id);
    setForm({ title: p.title || "", cat: p.cat || "عام", author: p.author || defaultAuthor, date: p.date || "", image: p.image || "", body: p.body || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setForm(empty); setEditId(""); if (fileRef.current) fileRef.current.value = ""; }
  function remove(id) {
    if (!confirm("حذف هذا المقال من المدوّنة؟")) return;
    persistLocal(() => Store.removeBlog(id), () => apiRemove("blog", id));
    reload(); toast("تم حذف المقال");
  }
  function resetAll() {
    if (!confirm("حذف كل مقالات المدوّنة؟")) return;
    persistLocal(() => Store.saveBlog([]), () => apiWipe("blog"));
    reload();
    toast("تم مسح المقالات");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{editId ? "تعديل مقال" : "إضافة مقال جديد"}</h2>
        <p className="muted">اكتب مقالًا لينشر مباشرةً في صفحة «المدوّنة» بالموقع.</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full"><label>عنوان المقال</label><input type="text" value={form.title} onChange={set("title")} placeholder="مثال: كيف تعيش مع آية؟" /></div>
          <div className="field"><label>التصنيف</label>
            <select value={form.cat} onChange={set("cat")}>{CATS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          </div>
          {!ownerOnly ? (
            <div className="field"><label>الكاتب</label><input type="text" value={form.author} onChange={set("author")} placeholder="اسم الكاتب" /></div>
          ) : (
            <div className="field"><label>الكاتب</label><input type="text" value={defaultAuthor} readOnly /></div>
          )}
          <div className="field"><label>التاريخ (اختياري)</label><input type="text" value={form.date} onChange={set("date")} placeholder="مثال: 1447/12/05هـ" /></div>
          <div className="field field--full">
            <label>صورة المقال (اختياري)</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={onImage} />
            {form.image && (
              <div style={{ marginTop: 8, display: "flex", gap: 10, alignItems: "center" }}>
                <img src={form.image} alt="" style={{ width: 90, height: 60, objectFit: "cover", borderRadius: 8 }} />
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={clearImage}>إزالة الصورة</button>
              </div>
            )}
          </div>
          <div className="field field--full"><label>نص المقال</label>
            <textarea rows="6" value={form.body} onChange={set("body")} placeholder="اكتب محتوى المقال هنا… يمكنك ترك سطرٍ فارغٍ بين الفقرات." />
          </div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "نشر المقال"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={reset}>إلغاء</button>}
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>{ownerOnly ? "مقالاتي" : "مقالات المدوّنة"}</h2><p className="muted">{ownerOnly ? "المقالات التي نشرتها." : "كل المقالات المنشورة في الموقع."}</p></div>
          {!ownerOnly && <button className="btn btn--gold-outline btn--sm" onClick={resetAll}>مسح الكل</button>}
        </div>
        {!list.length ? (
          <p className="muted" style={{ padding: "10px 2px" }}>لا توجد مقالات بعد — أضِف مقالًا من الأعلى.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>العنوان</th><th>التصنيف</th><th>الكاتب</th><th>التاريخ</th><th></th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td>{p.cat || "—"}</td>
                    <td>{p.author || "—"}</td>
                    <td>{p.date || "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="icon-btn" title="تعديل" onClick={() => edit(p)}>✎</button>
                      <button className="icon-btn" title="حذف" onClick={() => remove(p.id)}>✕</button>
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
