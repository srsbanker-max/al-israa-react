import { useMemo, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";
import { fmtMoney, parseFeeAmount, feeStatusLabel, feeStatusClass, sumFees, CURRENCY_LABEL_AR } from "../../lib/fees.js";
import ExportBar from "../ExportBar.jsx";
import { buildFeesListReport } from "../../lib/reports.js";
import { NameWithView } from "../ViewFileBtn.jsx";

const todayISO = () => new Date().toISOString().slice(0, 10);

function fmtD(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  catch { return d; }
}

const EMPTY = { studentId: "", title: "", amount: "", dueDate: "", status: "pending", note: "" };

export default function FeesPanel({ students, fees, reload, toast, onOpenStudent }) {
  const [filterStudent, setFilterStudent] = useState("all");
  const [form, setForm] = useState(() => ({ ...EMPTY, dueDate: todayISO() }));
  const [editId, setEditId] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const filtered = useMemo(() => {
    const list = [...(fees || [])].sort((a, b) => String(b.createdAt || b.dueDate).localeCompare(String(a.createdAt || a.dueDate)));
    if (filterStudent === "all") return list;
    return list.filter((f) => f.studentId === filterStudent);
  }, [fees, filterStudent]);

  const stats = useMemo(() => ({
    pending: sumFees(fees, "pending"),
    paid: sumFees(fees, "paid"),
    count: fees.length,
  }), [fees]);

  const studentName = (id) => students.find((s) => s.id === id)?.name || "—";
  const feesReport = useMemo(() => buildFeesListReport(filtered, students), [filtered, students]);

  function submit(e) {
    e.preventDefault();
    const amount = parseFeeAmount(form.amount);
    if (!form.studentId) { toast("اختر الطالب"); return; }
    if (!form.title.trim()) { toast("اكتب وصف المستحق"); return; }
    if (amount == null) { toast("أدخل مبلغًا صحيحًا"); return; }
    const entry = {
      studentId: form.studentId,
      title: form.title.trim(),
      amount,
      dueDate: form.dueDate || "",
      status: form.status === "paid" ? "paid" : "pending",
      note: form.note.trim(),
    };
    if (editId) {
      persistLocal(() => Store.updateFee(editId, entry), () => apiPatch("fees", editId, entry));
      toast("تم تحديث المستحق");
    } else {
      const withId = { ...entry, id: "fee" + Date.now(), createdAt: new Date().toISOString() };
      persistLocal(() => Store.addFee(withId), () => apiAdd("fees", withId));
      toast("تمت إضافة المستحق");
    }
    resetForm();
    reload();
  }

  function edit(f) {
    setEditId(f.id);
    setForm({
      studentId: f.studentId,
      title: f.title || "",
      amount: String(f.amount ?? ""),
      dueDate: f.dueDate || todayISO(),
      status: f.status || "pending",
      note: f.note || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm({ ...EMPTY, dueDate: todayISO(), studentId: filterStudent !== "all" ? filterStudent : "" });
    setEditId("");
  }

  function remove(id) {
    if (!confirm("حذف هذا المستحق؟")) return;
    persistLocal(() => Store.removeFee(id), () => apiRemove("fees", id));
    reload();
    toast("تم الحذف");
  }

  function togglePaid(f) {
    const status = f.status === "paid" ? "pending" : "paid";
    persistLocal(() => Store.updateFee(f.id, { status }), () => apiPatch("fees", f.id, { status }));
    reload();
    toast(f.status === "paid" ? "أُعيد كمستحق" : "تم تسجيل الدفع");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-stats">
        <div className="admin-stat"><b>{fmtMoney(stats.pending)}</b><span>إجمالي المستحقات</span></div>
        <div className="admin-stat"><b>{fmtMoney(stats.paid)}</b><span>إجمالي المدفوع</span></div>
        <div className="admin-stat"><b>{stats.count}</b><span>عدد البنود</span></div>
      </div>

      <div className="admin-card">
        <h2>{editId ? "تعديل مستحق" : "إضافة مستحق مالي"}</h2>
        <p className="muted">يُدخلها مدير المقرأة فقط — تظهر للطالب في خانة «المستحقات المالية».</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full">
            <label>الطالب</label>
            <select value={form.studentId} onChange={set("studentId")} required>
              <option value="">— اختر طالبًا —</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.program}</option>)}
            </select>
          </div>
          <div className="field field--full">
            <label>البند / الوصف</label>
            <input type="text" value={form.title} onChange={set("title")} placeholder="مثال: رسوم الفصل الأول / اشتراك شهري" required />
          </div>
          <div className="field">
            <label>{"المبلغ (" + CURRENCY_LABEL_AR + " ₪)"}</label>
            <input type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} placeholder="500" dir="ltr" required />
          </div>
          <div className="field">
            <label>تاريخ الاستحقاق</label>
            <input type="date" value={form.dueDate} onChange={set("dueDate")} />
          </div>
          <div className="field">
            <label>الحالة</label>
            <select value={form.status} onChange={set("status")}>
              <option value="pending">مستحق</option>
              <option value="paid">مدفوع</option>
            </select>
          </div>
          <div className="field field--full">
            <label>ملاحظة (اختياري)</label>
            <input type="text" value={form.note} onChange={set("note")} placeholder="تفاصيل إضافية للطالب" />
          </div>
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة المستحق"}</button>
            {editId && <button type="button" className="btn btn--ghost btn--sm" onClick={resetForm}>إلغاء</button>}
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>المستحقات المسجّلة</h2>
            <p className="muted">{filtered.length} بندًا</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
            <ExportBar
              title="تقرير المستحقات المالية"
              filename={feesReport.filename}
              headers={feesReport.headers}
              rows={feesReport.rows}
              stats={feesReport.stats}
              toast={toast}
            />
            <div className="field" style={{ minWidth: 220, margin: 0 }}>
              <label htmlFor="feeFilter">تصفية حسب الطالب</label>
              <select id="feeFilter" value={filterStudent} onChange={(e) => setFilterStudent(e.target.value)}>
                <option value="all">جميع الطلاب</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>الطالب</th><th>البند</th><th>المبلغ</th><th>الاستحقاق</th><th>الحالة</th><th>ملاحظة</th><th></th></tr>
            </thead>
            <tbody>
              {!filtered.length ? (
                <tr><td colSpan="7" className="schedule__empty">لا توجد مستحقات — أضف من النموذج أعلاه.</td></tr>
              ) : filtered.map((f) => (
                <tr key={f.id}>
                  <td>
                    <NameWithView
                      name={studentName(f.studentId)}
                      title={`عرض ملف ${studentName(f.studentId)}`}
                      onView={onOpenStudent && f.studentId ? () => onOpenStudent(f.studentId) : undefined}
                    />
                  </td>
                  <td>{f.title}</td>
                  <td dir="ltr">{fmtMoney(f.amount)}</td>
                  <td>{fmtD(f.dueDate)}</td>
                  <td>
                    <span
                      className={"status-pill " + feeStatusClass(f.status)}
                      style={{ cursor: "pointer" }}
                      title="اضغط لتبديل الحالة"
                      onClick={() => togglePaid(f)}
                    >
                      {feeStatusLabel(f.status)}
                    </span>
                  </td>
                  <td className="muted">{f.note || "—"}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button type="button" className="icon-btn" title="تعديل" onClick={() => edit(f)}>✎</button>
                    <button type="button" className="icon-btn" title="حذف" onClick={() => remove(f.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
