/* ============================================================
   طباعة عنصر DOM في نافذة مستقلة (مع نسخ أنماط الصفحة) —
   تُستخدم لطباعة/حفظ شهادات لوحة الشرف PDF.
   ============================================================ */
export function printNode(node, title = "شهادة") {
  if (!node) return;
  const styles = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]')
  ).map((n) => n.outerHTML).join("\n");

  const w = window.open("", "_blank", "width=1024,height=760");
  if (!w) { alert("يرجى السماح بالنوافذ المنبثقة لطباعة الشهادة."); return; }

  w.document.open();
  w.document.write(
    '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">' +
    "<title>" + title + "</title>" + styles +
    "<style>html,body{margin:0;background:#fff}" +
    "body{display:flex;justify-content:center;align-items:flex-start;padding:24px}" +
    ".hcert{width:900px;max-width:96vw}" +
    "@page{size:A4 landscape;margin:10mm}" +
    "@media print{body{padding:0}.hcert{width:100%;box-shadow:none}}</style>" +
    "</head><body>" + node.outerHTML + "</body></html>"
  );
  w.document.close();
  w.focus();
  setTimeout(() => { try { w.print(); } catch (e) { /* ignore */ } }, 450);
}
