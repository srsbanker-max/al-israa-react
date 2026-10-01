import Store from "../lib/store.js";
import { downloadExcel, printReport } from "../lib/reports.js";

/**
 * شريط موحّد: Excel + PDF + طباعة
 * يعمل على أي قائمة جداول عبر headers + rows
 */
export default function ExportBar({
  title,
  filename = "تقرير",
  headers = [],
  rows = [],
  stats = [],
  subtitle = "",
  footer = "",
  toast,
  academyName,
  disabled = false,
  className = "",
}) {
  const empty = disabled || !rows.length;
  const academy = academyName || Store.getSettings()?.academyName || "أكاديمية و مقرأة الإسراء العالمية";

  function doExcel() {
    if (empty) { toast?.("لا توجد بيانات للتصدير"); return; }
    const day = new Date().toISOString().slice(0, 10);
    downloadExcel(`${filename}-${day}`, headers, rows, title || "تقرير");
    toast?.("تم تنزيل ملف Excel");
  }

  function doPrint(asPdf) {
    if (empty) { toast?.("لا توجد بيانات للطباعة"); return; }
    const ok = printReport({
      title,
      subtitle: subtitle || (asPdf ? "تصدير PDF — اختر «حفظ كـ PDF» من نافذة الطباعة" : "طباعة التقرير"),
      academyName: academy,
      stats,
      headers,
      rows,
      footer,
    });
    if (!ok) toast?.("تعذّر فتح نافذة الطباعة — اسمح بالنوافذ المنبثقة");
    else if (asPdf) toast?.("اختر «حفظ كـ PDF» من نافذة الطباعة");
  }

  return (
    <div className={"export-bar " + className} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button type="button" className="btn btn--gold-outline btn--sm" disabled={empty} onClick={doExcel} title="تنزيل ملف Excel">
        Excel
      </button>
      <button type="button" className="btn btn--gold-outline btn--sm" disabled={empty} onClick={() => doPrint(true)} title="حفظ كـ PDF من نافذة الطباعة">
        PDF
      </button>
      <button type="button" className="btn btn--gold-outline btn--sm" disabled={empty} onClick={() => doPrint(false)} title="طباعة مباشرة">
        طباعة
      </button>
    </div>
  );
}
