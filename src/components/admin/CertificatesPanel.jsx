import { useState, useEffect, useMemo } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiPatch, apiRemove } from "../../lib/persist.js";
import { loadCertificates } from "../../lib/data.js";
import { issueCertificate } from "../../lib/certificate.js";
import CertModal, { buildCertOpts } from "./CertModal.jsx";
import ExportBar from "../ExportBar.jsx";
import { buildCertificatesReport } from "../../lib/reports.js";
import { NameWithView } from "../ViewFileBtn.jsx";

function fmt(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  catch (e) { return d; }
}

export default function CertificatesPanel({ toast, onOpenStudent, onOpenTeacher }) {
  const [v, setV] = useState(0);
  const [certs, setCerts] = useState(() => Store.getCertificates());
  const reload = async () => {
    try {
      setCerts(await loadCertificates());
    } catch (_) {
      setCerts(Store.getCertificates());
    }
    setV((x) => x + 1);
  };

  useEffect(() => { reload(); }, []);

  const [editForm, setEditForm] = useState(null);

  const noById = useMemo(() => {
    const m = {};
    Store.getRegistrations().forEach((r) => { if (r.studentNo) m[r.id] = r.studentNo; });
    return m;
  }, [v]);
  const withNo = (c) => ({ ...c, studentNo: c.studentNo || noById[c.studentId] || "" });

  function reprint(c) {
    issueCertificate(buildCertOpts(withNo(c)));
  }
  function startEdit(c) {
    setEditForm(withNo(c));
  }
  function saveEdit() {
    if (!editForm) return;
    persistLocal(
      () => Store.updateCertificate(editForm.id, editForm),
      () => apiPatch("certificates", editForm.id, editForm)
    );
    issueCertificate(buildCertOpts(editForm));
    toast("تم حفظ التعديل وإعادة إصدار الشهادة");
    setEditForm(null);
    reload();
  }
  function remove(id) {
    if (!confirm("حذف هذه الشهادة من السجل؟")) return;
    persistLocal(
      () => Store.removeCertificate(id),
      () => apiRemove("certificates", id)
    );
    toast("تم حذف الشهادة");
    reload();
  }

  const certReport = useMemo(() => buildCertificatesReport(certs), [certs]);

  return (
    <section className="admin-panel active" data-v={v}>
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>الشهادات الصادرة</h2>
            <p className="muted">سجلٌّ بكل الشهادات الرسمية التي أُصدرت. يمكنك تعديل أي شهادة أو إعادة طباعتها أو حذفها.</p>
          </div>
          <ExportBar
            title="تقرير الشهادات الصادرة"
            filename={certReport.filename}
            headers={certReport.headers}
            rows={certReport.rows}
            stats={certReport.stats}
            toast={toast}
          />
        </div>

        {certs.length === 0 ? (
          <p className="schedule__empty">لا توجد شهادات صادرة بعد. أصدر شهادة من «ملفات الطلاب ← 🏅 إصدار شهادة».</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>رقم الطالب</th>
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
                    <td><b>{withNo(c).studentNo || "—"}</b></td>
                    <td>
                      <NameWithView
                        name={c.name || "—"}
                        title={c.name ? `عرض ملف ${c.name}` : ""}
                        onView={onOpenStudent && c.studentId ? () => onOpenStudent(c.studentId) : undefined}
                      />
                    </td>
                    <td>{c.juzText || c.program || "—"}</td>
                    <td>{c.grade || "—"}</td>
                    <td>
                      <NameWithView
                        name={c.supervisor || "—"}
                        title={c.supervisor ? `عرض ملف المعلّم ${c.supervisor}` : ""}
                        onView={c.supervisor && onOpenTeacher ? () => onOpenTeacher(c.supervisor) : undefined}
                      />
                    </td>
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
