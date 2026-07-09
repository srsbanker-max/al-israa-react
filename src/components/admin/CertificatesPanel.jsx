import { useState } from "react";
import Store from "../../lib/store.js";
import { issueCertificate } from "../../lib/certificate.js";
import CertModal, { buildCertOpts } from "./CertModal.jsx";

function fmt(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  catch (e) { return d; }
}

export default function CertificatesPanel({ toast }) {
  const [v, setV] = useState(0);
  const reload = () => setV((x) => x + 1);
  const certs = Store.getCertificates();

  const [editForm, setEditForm] = useState(null);

  function reprint(c) {
    issueCertificate(buildCertOpts(c));
  }
  function startEdit(c) {
    setEditForm({ ...c });
  }
  function saveEdit() {
    if (!editForm) return;
    Store.updateCertificate(editForm.id, editForm);
    issueCertificate(buildCertOpts(editForm));
    toast("تم حفظ التعديل وإعادة إصدار الشهادة");
    setEditForm(null);
    reload();
  }
  function remove(id) {
    if (!confirm("حذف هذه الشهادة من السجل؟")) return;
    Store.removeCertificate(id);
    toast("تم حذف الشهادة");
    reload();
  }

  return (
    <section className="admin-panel active" data-v={v}>
      <div className="admin-card">
        <h2>الشهادات الصادرة</h2>
        <p className="muted">سجلٌّ بكل الشهادات الرسمية التي أُصدرت. يمكنك تعديل أي شهادة أو إعادة طباعتها أو حذفها.</p>

        {certs.length === 0 ? (
          <p className="schedule__empty">لا توجد شهادات صادرة بعد. أصدر شهادة من «ملفات الطلاب ← 🏅 إصدار شهادة».</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>الطالب/ة</th>
                  <th>الجزء المسرود</th>
                  <th>التقدير</th>
                  <th>المعلّم/ة</th>
                  <th>تاريخ الإصدار</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name || "—"}</td>
                    <td>{c.juzText || c.program || "—"}</td>
                    <td>{c.grade || "—"}</td>
                    <td>{c.supervisor || "—"}</td>
                    <td>{fmt(c.issuedAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button className="btn btn--gold btn--sm" onClick={() => startEdit(c)}>✎ تعديل</button>
                        <button className="btn btn--gold-outline btn--sm" onClick={() => reprint(c)}>🖨 طباعة</button>
                        <button className="btn btn--danger btn--sm" onClick={() => remove(c.id)}>حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editForm && (
        <CertModal
          form={editForm}
          setForm={setEditForm}
          onSubmit={saveEdit}
          onClose={() => setEditForm(null)}
          title="تعديل الشهادة"
          submitLabel="💾 حفظ وإعادة الإصدار"
        />
      )}
    </section>
  );
}
