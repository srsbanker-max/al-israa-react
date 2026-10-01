import { useEffect, useRef, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove, apiWipe } from "../../lib/persist.js";
import { putPdfBlob, getPdfObjectUrl, deletePdfBlob } from "../../lib/pdfStorage.js";
import { extractGoogleDriveId, googleDrivePreviewUrl, googleDriveViewUrl } from "../../lib/media.js";
import { MAX_LIBRARY_PDF_MB, isLibraryDriveUrl } from "../../lib/library.js";
import { uploadFile, MAX_UPLOAD_MB, isPublicFileUrl } from "../../lib/upload.js";
import { DriveShareHelp } from "../DriveAudioPlayer.jsx";

const EMPTY = {
  icon: "📚",
  ar: "",
  en: "",
  arT: "",
  enT: "",
  url: "",
  pdfRef: "",
  pdfName: "",
  cta: "افتح",
  ctaEn: "Open",
};

export default function LibraryPanel({ items, reload, toast }) {
  const [form, setForm] = useState(() => ({ ...EMPTY }));
  const [editId, setEditId] = useState("");
  const [previewSrc, setPreviewSrc] = useState("");
  const pdfInputRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const drivePreviewId = extractGoogleDriveId(form.url);

  useEffect(() => {
    let blobUrl = "";
    let alive = true;

    async function loadPreview() {
      if (form.pdfRef) {
        try {
          blobUrl = await getPdfObjectUrl(form.pdfRef);
          if (alive) setPreviewSrc(blobUrl);
        } catch {
          if (alive) setPreviewSrc("");
        }
        return;
      }
      if (alive) setPreviewSrc("");
    }

    loadPreview();
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [form.pdfRef]);

  function onUrlChange(e) {
    const v = e.target.value;
    setForm((f) => {
      if (v.trim() && f.pdfRef) {
        const saved = editId ? items.find((m) => m.id === editId) : null;
        if (f.pdfRef !== saved?.pdfRef) deletePdfBlob(f.pdfRef);
      }
      return { ...f, url: v, pdfRef: v.trim() ? "" : f.pdfRef, pdfName: v.trim() ? "" : f.pdfName };
    });
  }

  async function onPdfFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const okType = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!okType) { toast("يرجى اختيار ملف PDF"); return; }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      toast("الملف أكبر من " + MAX_UPLOAD_MB + "MB — ارفعه على Google Drive أو استضافة والصق الرابط");
      return;
    }
    try {
      const up = await uploadFile(file, "library");
      const saved = editId ? items.find((m) => m.id === editId) : null;
      const oldRef = form.pdfRef;
      if (oldRef && oldRef !== saved?.pdfRef) await deletePdfBlob(oldRef);
      setForm((f) => ({ ...f, url: up.url, pdfRef: "", pdfName: file.name }));
      toast("تم رفع PDF إلى الخادم — اضغط «إضافة للمكتبة» ليظهر للزوار");
    } catch (err) {
      try {
        const id = "pdf_" + Date.now();
        await putPdfBlob(id, file);
        setForm((f) => ({ ...f, url: "", pdfRef: id, pdfName: file.name }));
        toast((err && err.message) || "حُفظ الملف على هذا الجهاز فقط.");
      } catch {
        toast("تعذّر حفظ الملف — جرّب رابط PDF أو Google Drive");
      }
    }
  }

  async function clearPdf() {
    const saved = editId ? items.find((m) => m.id === editId) : null;
    if (form.pdfRef && form.pdfRef !== saved?.pdfRef) {
      await deletePdfBlob(form.pdfRef);
    }
    setForm((f) => ({ ...f, pdfRef: "", pdfName: "" }));
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }

  function submit(e) {
    e.preventDefault();
    const entry = {
      icon: form.icon.trim() || "📚",
      ar: form.ar.trim(),
      en: form.en.trim(),
      arT: form.arT.trim(),
      enT: form.enT.trim(),
      url: form.url.trim(),
      pdfRef: form.pdfRef || "",
      pdfName: form.pdfName || "",
      cta: form.cta.trim() || "افتح",
      ctaEn: form.ctaEn.trim() || "Open",
    };
    if (!entry.ar) { toast("اكتب عنوان العنصر بالعربية"); return; }
    if (!entry.url && !entry.pdfRef) {
      toast("أضف رابطًا (PDF أو Google Drive) أو ارفع ملف PDF");
      return;
    }
    if (isPublicFileUrl(entry.url)) entry.pdfRef = "";
    if (editId) {
      const prev = items.find((m) => m.id === editId);
      if (prev?.pdfRef && prev.pdfRef !== entry.pdfRef) {
        deletePdfBlob(prev.pdfRef);
      }
      persistLocal(() => Store.updateLibrary(editId, entry), () => apiPatch("library", editId, { ...entry, id: editId }));
      toast("تم تحديث العنصر على الموقع");
    } else {
      const withId = { ...entry, id: "lib" + Date.now() };
      persistLocal(() => Store.addLibrary(withId), () => apiAdd("library", withId));
      toast("تمت الإضافة إلى المكتبة على الموقع");
    }
    resetForm();
    reload();
  }

  function edit(item) {
    setEditId(item.id);
    setForm({
      icon: item.icon || "📚",
      ar: item.ar || "",
      en: item.en || "",
      arT: item.arT || "",
      enT: item.enT || "",
      url: item.url || "",
      pdfRef: item.pdfRef || "",
      pdfName: item.pdfName || "",
      cta: item.cta || "افتح",
      ctaEn: item.ctaEn || "Open",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm({ ...EMPTY });
    setEditId("");
    setPreviewSrc("");
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }

  async function remove(id) {
    if (!confirm("حذف هذا العنصر من المكتبة؟")) return;
    const item = items.find((m) => m.id === id);
    if (item?.pdfRef) await deletePdfBlob(item.pdfRef);
    persistLocal(() => Store.removeLibrary(id), () => apiRemove("library", id));
    reload();
    toast("تم الحذف");
  }

  function resetAll() {
    if (!confirm("حذف كل عناصر المكتبة؟")) return;
    persistLocal(() => Store.saveLibrary([]), () => apiWipe("library"));
    reload();
    toast("تم مسح المكتبة");
  }

  function linkLabel(it) {
    if (it.pdfRef) return it.pdfName ? "PDF: " + it.pdfName : "PDF مرفوع";
    if (isLibraryDriveUrl(it.url)) return "Google Drive";
    return it.url || "—";
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>المكتبة</h2>
        <p className="muted">أضف كتبًا ومصادر — ارفع PDF من جهازك (حتى {MAX_LIBRARY_PDF_MB}MB)، أو الصق رابط PDF مباشر، أو رابط Google Drive للقراءة والتحميل لجميع الزوار.</p>
      </div>

      <div className="admin-card">
        <h2>{editId ? "تعديل عنصر" : "إضافة عنصر جديد"}</h2>
        <form className="admin-form" onSubmit={submit}>
          <div className="field"><label>أيقونة (إيموجي)</label><input type="text" value={form.icon} onChange={set("icon")} placeholder="📚" /></div>
          <div className="field field--full"><label>العنوان (عربي)</label><input type="text" value={form.ar} onChange={set("ar")} placeholder="مثال: كتاب التجويد" required /></div>
          <div className="field field--full"><label>Title (English — optional)</label><input type="text" value={form.en} onChange={set("en")} placeholder="Tajweed book" /></div>
          <div className="field field--full"><label>الوصف (عربي)</label><textarea rows="2" value={form.arT} onChange={set("arT")} placeholder="وصف مختصر للمصدر…" /></div>
          <div className="field field--full"><label>Description (English — optional)</label><textarea rows="2" value={form.enT} onChange={set("enT")} placeholder="Short description…" /></div>

          <div className="field field--full">
            <label>رفع ملف PDF (للتحميل أو القراءة)</label>
            <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" onChange={onPdfFile} />
            <span className="muted" style={{ fontSize: ".8rem", marginTop: 4, display: "block" }}>
              {"حتى " + MAX_LIBRARY_PDF_MB + "MB — للملفات الأكبر استخدم Google Drive أدناه"}
            </span>
            {previewSrc && !drivePreviewId && (
              <div className="media-admin__preview">
                <a className="btn btn--gold-outline btn--sm" href={previewSrc} target="_blank" rel="noopener noreferrer">
                  معاينة PDF ↗
                </a>
                {form.pdfName && <p className="muted" style={{ fontSize: ".8rem", margin: "6px 0" }}>{form.pdfName}</p>}
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={clearPdf}>إزالة الملف</button>
              </div>
            )}
          </div>

          <div className="field field--full">
            <label>أو رابط PDF / Google Drive / موقع</label>
            <input
              type="text"
              value={form.url}
              onChange={onUrlChange}
              placeholder="https://drive.google.com/file/d/... أو https://...pdf أو #register"
              dir="ltr"
            />
            <span className="muted" style={{ fontSize: ".8rem", marginTop: 4, display: "block" }}>
              يدعم رابط PDF مباشر أو Google Drive — أو #قسم داخل الصفحة. يُستخدم إذا لم ترفع ملفًا.
            </span>
            {drivePreviewId && (
              <div className="media-admin__preview">
                <DriveShareHelp en={false} kind="pdf" />
                <div className="media__video library-admin__pdf-preview">
                  <iframe
                    src={googleDrivePreviewUrl(drivePreviewId)}
                    title="معاينة PDF"
                    allow="autoplay"
                  />
                </div>
                <a
                  className="btn btn--gold-outline btn--sm"
                  href={googleDriveViewUrl(drivePreviewId)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  فتح الملف في Drive والتحقق من المشاركة ↗
                </a>
                <p className="muted" style={{ fontSize: ".8rem", margin: "8px 0 0" }}>
                  إذا ظهر «يجب طلب الإذن» غيّر المشاركة إلى «Anyone with the link» ثم انشر من جديد.
                </p>
              </div>
            )}
          </div>

          <div className="field"><label>نص الزر (عربي)</label><input type="text" value={form.cta} onChange={set("cta")} placeholder="حمّل / اقرأ / افتح" /></div>
          <div className="field"><label>Button (English)</label><input type="text" value={form.ctaEn} onChange={set("ctaEn")} placeholder="Download / Read / Open" /></div>
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة للمكتبة"}</button>
            {editId && <button type="button" className="btn btn--ghost btn--sm" onClick={resetForm}>إلغاء</button>}
            <a className="btn btn--ghost btn--sm" href="/#library" target="_blank" rel="noopener noreferrer">معاينة المكتبة ↗</a>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>عناصر المكتبة المنشورة</h2>
            <p className="muted">{items.length} عنصرًا</p>
          </div>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={resetAll}>مسح الكل</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>☆</th><th>العنوان</th><th>المصدر</th><th></th></tr>
            </thead>
            <tbody>
              {!items.length ? (
                <tr><td colSpan="4" className="schedule__empty">لا توجد عناصر — أضف من النموذج أعلاه.</td></tr>
              ) : items.map((it) => (
                <tr key={it.id}>
                  <td>{it.icon || "📚"}</td>
                  <td><strong>{it.ar || it.en}</strong></td>
                  <td className="muted" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} dir="ltr">{linkLabel(it)}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button type="button" className="icon-btn" title="تعديل" onClick={() => edit(it)}>✎</button>
                    <button type="button" className="icon-btn" title="حذف" onClick={() => remove(it.id)}>✕</button>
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
