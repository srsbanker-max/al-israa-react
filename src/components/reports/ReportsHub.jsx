import { downloadCsv, printReport, fmtReportDate } from "../../lib/reports.js";

function ReportCard({ report, academyName, toast }) {
  const preview = report.build();
  const hasRows = preview.rows && preview.rows.length > 0;

  function runPrint() {
    if (!hasRows && report.requireData !== false) {
      toast("لا توجد بيانات في هذا التقرير");
      return;
    }
    const data = report.build();
    const ok = printReport({
      title: report.title,
      subtitle: data.subtitle || report.description,
      academyName,
      stats: data.stats,
      headers: data.headers,
      rows: data.rows,
      footer: report.footer,
    });
    if (!ok) toast("يرجى السماح بالنوافذ المنبثقة للطباعة");
  }

  function runCsv() {
    if (!hasRows) { toast("لا توجد بيانات للتصدير"); return; }
    const data = report.build();
    const date = new Date().toISOString().slice(0, 10);
    downloadCsv((data.filename || "report") + "-" + date + ".csv", data.headers, data.rows);
    toast("تم تنزيل CSV");
  }

  return (
    <article className="report-card">
      <div className="report-card__head">
        <span className="report-card__ic">{report.icon || "📄"}</span>
        <div>
          <h3 className="report-card__title">{report.title}</h3>
          <p className="muted report-card__desc">{report.description}</p>
        </div>
      </div>
      {preview.stats?.length > 0 && (
        <div className="report-card__stats">
          {preview.stats.slice(0, 4).map((s, i) => (
            <span key={i}><b>{s.value}</b> {s.label}</span>
          ))}
        </div>
      )}
      <div className="report-card__actions">
        <button type="button" className="btn btn--gold btn--sm" onClick={runPrint}>🖨 طباعة / PDF</button>
        {report.csv !== false && (
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={runCsv}>⬇ CSV</button>
        )}
      </div>
    </article>
  );
}

export default function ReportsHub({ title, lead, reports, academyName, toast, extra }) {
  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{title}</h2>
        <p className="muted">{lead}</p>
        <p className="muted" style={{ fontSize: ".82rem" }}>تاريخ اليوم: {fmtReportDate()}</p>
      </div>
      {extra}
      <div className="reports-grid">
        {reports.map((r) => (
          <ReportCard key={r.id} report={r} academyName={academyName} toast={toast} />
        ))}
      </div>
    </section>
  );
}
