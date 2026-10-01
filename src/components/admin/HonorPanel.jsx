import { useEffect, useRef, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove, apiWipe } from "../../lib/persist.js";
import { uploadFile } from "../../lib/upload.js";
import { printNode } from "../../lib/printNode.js";
import HonorCertificate from "../HonorCertificate.jsx";
import ExportBar from "../ExportBar.jsx";
import { buildHonorsReport } from "../../lib/reports.js";

const EMPTY = { name: "", gender: "male", title: "", program: "", teacher: "", date: "", body: "", image: "", studentNo: "", studentId: "" };
const GLABEL = { male: "طالب", female: "طالبة" };

export default function HonorPanel({ honors, reload, toast, tab: tabProp, onTab }) {
  const [tabState, setTabState] = useState("list");
  const [printMount, setPrintMount] = useState(false);
  const tab = tabProp || tabState;
  const setTab = onTab || setTabState;
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState("");
  const settings = Store.getSettings();
  const previewRef = useRef(null);
  const printRefs = useRef({});
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const students = Store.getRegistrations()
    .filter((r) => r.status === "approved" || r.status === "done")
    .sort((a, b) => (Number(a.studentNo) || 1e9) - (Number(b.studentNo) || 1e9));

  function pickStudent(e) {
    const s = students.find((r) => r.id === e.target.value);
    if (!s) { setForm((f) => ({ ...f, studentId: "" })); return; }
    setForm((f) => ({
      ...f,
      studentId: s.id,
      studentNo: s.studentNo ? String(s.studentNo) : "",
      name: s.name || f.name,
      gender: s.gender === "female" ? "female" : s.gender === "male" ? "male" : f.gender,
      program: Store.PROGRAMS.includes(s.program) ? s.program : f.program,
      teacher: s.supervisor || f.teacher,
    }));
  }

  useEffect(() => {
    const id = requestAnimationFrame(() => setPrintMount(true));
    return () => cancelAnimationFrame(id);
  }, []);

  async function onImage(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) { toast("حجم الصورة كبير — استخدم صورة أصغر من 2.5MB"); return; }
    try {
      const up = await uploadFile(file, "honors");
      setForm((f) => ({ ...f, image: up.url }));
    } catch (err) {
      toast((err && err.message) || "تعذّر رفع الصورة");
    }
  }
  function clearImage() {
    setForm((f) => ({ ...f, image: "" }));
    if (fileRef.current) fileRef.current.value = "";
  }

  function submit(e) {
    e.preventDefault();
    const entry = {
      name: form.name.trim(), gender: form.gender, title: form.title.trim(),
      program: form.program, teacher: form.teacher.trim(), date: form.date.trim(),
      body: form.body.trim(), image: form.image || "",
      studentNo: String(form.studentNo || "").trim(), studentId: form.studentId || "",
    };
    if (!entry.name && !entry.image) { toast("اكتب اسم الطالب أو ارفع صورة الشهادة"); return; }
    if (editId) {
      persistLocal(() => Store.updateHonor(editId, entry), () => apiPatch("honors", editId, entry));
      toast("تم تحديث الشهادة");
    } else {
      const withId = { ...entry, id: "h" + Date.now() };
      persistLocal(() => Store.addHonor(withId), () => apiAdd("honors", withId));
      toast("تمت إضافة الشهادة إلى لوحة الشرف");
    }
    reset();
    reload();
    setTab("list");
  }
  function edit(h) {
    setEditId(h.id);
    setForm({
      name: h.name || "", gender: h.gender || "male", title: h.title || "",
      program: h.program || "", teacher: h.teacher || "", date: h.date || "",
      body: h.body || "", image: h.image || "",
      studentNo: h.studentNo ? String(h.studentNo) : "", studentId: h.studentId || "",
    });
    setTab("edit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setForm(EMPTY); setEditId(""); if (fileRef.current) fileRef.current.value = ""; }
  function remove(id) {
    if (!confirm("حذف هذه الشهادة من لوحة الشرف؟")) return;
    persistLocal(() => Store.removeHonor(id), () => apiRemove("honors", id));
    reload(); toast("تم حذف الشهادة");
    if (editId === id) reset();
  }
  function resetAll() {
    if (!confirm("حذف كل شهادات لوحة الشرف؟")) return;
    persistLocal(() => Store.saveHonors([]), () => apiWipe("honors"));
    reload();
    toast("تم مسح الشهادات");
  }
  function printHonor(h) {
    printNode(printRefs.current[h.id], "شهادة " + (h.name || ""));
  }
  function goIssue() { reset(); setTab("issue"); }

  const preview = {
    name: form.name || "اسم الطالب", gender: form.gender, title: form.title,
    program: form.program, teacher: form.teacher, date: form.date, body: form.body, image: form.image,
    studentNo: form.studentNo,
  };

  /* ---- نموذج التعبئة (يُستخدم للإصدار والتعديل) ---- */
  function FormBlock() {
    return (
      <div className="honor-admin__split">
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full"><label>اختيار طالب مقبول (يُعبّئ الاسم ورقم الطالب تلقائيًا)</label>
            <select value={form.studentId} onChange={pickStudent}>
              <option value="">— إدخال يدوي —</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.studentNo ? `${s.studentNo} · ` : ""}{s.name}{s.program ? " — " + s.program : ""}</option>
              ))}
            </select>
          </div>
          <div className="field"><label>رقم الطالب</label><input type="text" inputMode="numeric" value={form.studentNo} onChange={set("studentNo")} placeholder="مثال: 12" /></div>
          <div className="field"><label>اسم الطالب/ة</label><input type="text" value={form.name} onChange={set("name")} placeholder="مثال: مريم محمد الحسن" /></div>
          <div className="field"><label>الصفة</label>
            <select value={form.gender} onChange={set("gender")}>
              <option value="male">طالب</option>
              <option value="female">طالبة</option>
            </select>
          </div>
          <div className="field"><label>البرنامج (اختياري)</label>
            <select value={form.program} onChange={set("program")}>
              <option value="">— بدون —</option>
              {Store.PROGRAMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field"><label>صفة مخصّصة (اختياري)</label><input type="text" value={form.title} onChange={set("title")} placeholder="يُترك فارغًا لاستخدام: الطالب/الطالبة" /></div>
          <div className="field field--full"><label>نص التكريم</label>
            <textarea rows="3" value={form.body} onChange={set("body")} placeholder="وذلك لتفوّقها واجتهادها في حفظ القرآن الكريم وإتمامها سورة البقرة حفظًا وإتقانًا…" />
          </div>
          <div className="field"><label>معلّم/ة الحلقة</label><input type="text" value={form.teacher} onChange={set("teacher")} placeholder="اسم المعلّم/ة" /></div>
          <div className="field"><label>التاريخ (اختياري)</label><input type="text" value={form.date} onChange={set("date")} placeholder="مثال: 1447هـ" /></div>
          <div className="field field--full">
            <label>رفع صورة شهادة جاهزة (اختياري)</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={onImage} />
            {form.image && <button type="button" className="btn btn--gold-outline btn--sm" style={{ marginTop: 8 }} onClick={clearImage}>إزالة الصورة</button>}
          </div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "نشر على لوحة الشرف"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={reset}>إلغاء</button>}
        </form>

        <div className="honor-admin__preview">
          <span className="honor-admin__preview-label">معاينة مباشرة</span>
          <HonorCertificate ref={previewRef} honor={preview} settings={settings} full />
          <button type="button" className="btn btn--gold-outline btn--sm" style={{ marginTop: 12 }}
            onClick={() => printNode(previewRef.current, "شهادة " + (preview.name || ""))}>
            🖨️ طباعة / حفظ PDF
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>لوحة الشرف</h2><p className="muted">اختر بندًا لإدارة شهادات شكر وتقدير الطلاب المتميّزين.</p></div>
        </div>
        {!tabProp && (
          <div className="admin-subtabs">
            <button className={tab === "issue" ? "active" : ""} onClick={goIssue}>🏅 إصدار شهادة</button>
            <button className={tab === "list" ? "active" : ""} onClick={() => setTab("list")}>📜 الشهادات الصادرة</button>
            <button className={tab === "edit" ? "active" : ""} onClick={() => setTab("edit")}>✎ تعديل شهادة</button>
          </div>
        )}
      </div>

      {/* ===== إصدار شهادة ===== */}
      {tab === "issue" && (
        <div className="admin-card">
          <h2>إصدار شهادة تكريم جديدة</h2>
          <p className="muted">عبّئ بيانات الشهادة لتظهر مباشرةً في صفحة «لوحة الشرف»، أو ارفع صورة شهادةٍ جاهزة.</p>
          {FormBlock()}
        </div>
      )}

      {/* ===== الشهادات الصادرة ===== */}
      {tab === "list" && (
        <div className="admin-card">
          <div className="admin-head-row">
            <div><h2>شهادات الشرف الصادرة</h2><p className="muted">الشهادات المنشورة حاليًا في صفحة لوحة الشرف ({honors.length}).</p></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {(() => {
                const report = buildHonorsReport(honors);
                return (
                  <ExportBar
                    title="تقرير لوحة الشرف"
                    filename={report.filename}
                    headers={report.headers}
                    rows={report.rows}
                    stats={report.stats}
                    toast={toast}
                  />
                );
              })()}
              <button className="btn btn--gold btn--sm" onClick={goIssue}>🏅 إصدار شهادة جديدة</button>
              <button className="btn btn--gold-outline btn--sm" onClick={() => setTab("edit")}>✎ تعديل الشهادات</button>
              <button className="btn btn--gold-outline btn--sm" onClick={resetAll}>مسح الكل</button>
            </div>
          </div>
          {!honors.length ? (
            <p className="muted" style={{ padding: "10px 2px" }}>لا توجد شهادات بعد — أصدر شهادةً من بند «إصدار شهادة».</p>
          ) : (
            <div className="honor-admin__list">
              {honors.map((h) => (
                <div className="honor-admin__item" key={h.id}>
                  <div className="honor-admin__thumb">
                    <HonorCertificate honor={h} settings={settings} />
                  </div>
                  <div className="honor-admin__meta">
                    <strong>{h.name || "(صورة شهادة)"}</strong>
                    <span className="muted">{h.studentNo ? "رقم " + h.studentNo + " · " : ""}{GLABEL[h.gender] || ""}{h.program ? " · " + h.program : ""}</span>
                    <div className="honor-admin__btns">
                      <button className="btn btn--gold btn--sm" onClick={() => edit(h)}>✎ تعديل</button>
                      <button className="btn btn--gold-outline btn--sm" onClick={() => printHonor(h)}>🖨 طباعة</button>
                      <button className="btn btn--danger btn--sm" onClick={() => remove(h.id)}>حذف</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== تعديل شهادة ===== */}
      {tab === "edit" && (
        <div className="admin-card">
          <h2>تعديل شهادة</h2>
          {!editId ? (
            <>
              <p className="muted">اختر الشهادة التي تريد تعديلها.</p>
              {!honors.length ? (
                <p className="muted" style={{ padding: "10px 2px" }}>لا توجد شهادات للتعديل بعد.</p>
              ) : (
                <div className="honor-admin__list">
                  {honors.map((h) => (
                    <div className="honor-admin__item" key={h.id}>
                      <div className="honor-admin__thumb" style={{ cursor: "pointer" }} onClick={() => edit(h)}>
                        <HonorCertificate honor={h} settings={settings} />
                      </div>
                      <div className="honor-admin__meta">
                        <strong>{h.name || "(صورة شهادة)"}</strong>
                        <span className="muted">{GLABEL[h.gender] || ""}{h.program ? " · " + h.program : ""}</span>
                        <div className="honor-admin__btns">
                          <button className="btn btn--gold btn--sm" onClick={() => edit(h)}>✎ تعديل هذه الشهادة</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="muted">تُعدّل الآن شهادة: <strong>{form.name || "(صورة شهادة)"}</strong>. <button type="button" className="linklike" onClick={reset}>اختيار شهادة أخرى</button></p>
              {FormBlock()}
            </>
          )}
        </div>
      )}

      {/* مصادر مخفية للطباعة — تُركَّب بعد أول إطار لتفادي وميض الشهادة على الشاشة */}
      {printMount && (
        <div className="honor-print-src" aria-hidden="true">
          {honors.map((h) => (
            <HonorCertificate key={h.id} ref={(el) => { printRefs.current[h.id] = el; }} honor={h} settings={settings} full />
          ))}
        </div>
      )}
    </section>
  );
}
