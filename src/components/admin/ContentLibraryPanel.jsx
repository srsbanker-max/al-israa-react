import { useEffect, useRef, useState } from "react";
import { putPdfBlob, getPdfObjectUrl, deletePdfBlob } from "../../lib/pdfStorage.js";
import { extractGoogleDriveId, googleDrivePreviewUrl, googleDriveViewUrl } from "../../lib/media.js";
import { MAX_LIBRARY_PDF_MB, isLibraryDriveUrl } from "../../lib/library.js";
import { DriveShareHelp } from "../DriveAudioPlayer.jsx";
import { CONTENT_LIBRARY_SECTIONS, getContentLibraryStore } from "../../lib/contentLibrarySections.js";
import { persistContentLibrary } from "../../lib/persist.js";
import { uploadFile, MAX_UPLOAD_MB, isPublicFileUrl } from "../../lib/upload.js";

const EMPTY = {
  icon: "",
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

export default function ContentLibraryPanel({ sectionKey, items, reload, toast }) {
  const cfg = CONTENT_LIBRARY_SECTIONS[sectionKey];
  const store = getContentLibraryStore(sectionKey);
  const admin = cfg?.admin || {};
  const [form, setForm] = useState(() => ({ ...EMPTY, icon: cfg?.defaultIcon || "📚" }));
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

  if (!cfg || !store) return null;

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
      toast("الملف أكبر من " + MAX_UPLOAD_MB + "MB — ارفعه على Google Drive والصق الرابط");
      return;
    }
    try {
      const up = await uploadFile(file, "content");
      const saved = editId ? items.find((m) => m.id === editId) : null;
      const oldRef = form.pdfRef;
      if (oldRef && oldRef !== saved?.pdfRef) await deletePdfBlob(oldRef);
      setForm((f) => ({ ...f, url: up.url, pdfRef: "", pdfName: file.name }));
      toast("تم رفع PDF إلى الخادم — اضغط «" + admin.addBtn + "» ليظهر للزوار");
    } catch (err) {
      try {
        const id = "pdf_" + Date.now();
        await putPdfBlob(id, file);
        const saved = editId ? items.find((m) => m.id === editId) : null;
        const oldRef = form.pdfRef;
        if (oldRef && oldRef !== id && oldRef !== saved?.pdfRef) await deletePdfBlob(oldRef);
        setForm((f) => ({ ...f, url: "", pdfRef: id, pdfName: file.name }));
        toast((err && err.message) || "حُفظ الملف على هذا الجهاز فقط.");
      } catch {
        toast("تعذّر حفظ الملف — جرّب رابط PDF أو Google Drive");
      }
    }
  }

  async function clearPdf() {
    const saved = editId ? items.find((m) => m.id === editId) : null;
    if (form.pdfRef && form.pdfRef !== saved?.pdfRef) await deletePdfBlob(form.pdfRef);
    setForm((f) => ({ ...f, pdfRef: "", pdfName: "" }));
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }

  function submit(e) {
    e.preventDefault();
    const entry = {
      icon: form.icon.trim() || cfg.defaultIcon,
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
      if (prev?.pdfRef && prev.pdfRef !== entry.pdfRef) deletePdfBlob(prev.pdfRef);
      store.update(editId, entry);
      toast("تم تحديث العنصر");
    } else {
      store.add(entry);
      toast("تمت الإضافة");
    }
    persistContentLibrary(sectionKey);
    resetForm();
    reload();
  }

  function edit(item) {
    setEditId(item.id);
    setForm({
      icon: item.icon || cfg.defaultIcon,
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
    setForm({ ...EMPTY, icon: cfg.defaultIcon });
    setEditId("");
    setPreviewSrc("");
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  }

  async function remove(id) {
    if (!confirm("حذف هذا العنصر؟")) return;
    const item = items.find((m) => m.id === id);
    if (item?.pdfRef) await deletePdfBlob(item.pdfRef);
    store.remove(id);
    persistContentLibrary(sectionKey);
    reload();
    toast("تم الحذف");
  }

  function resetAll() {
    if (!confirm("حذف كل عناصر «" + admin.title + "»؟")) return;
    store.save([]);
    persistContentLibrary(sectionKey);
    reload();
    toast("تم مسح القسم");
  }

  function linkLabel(it) {
    if (it.pdfRef) return it.pdfName ? "PDF: " + it.pdfName : "PDF مرفوع";
    if (isLibraryDriveUrl(it.url)) return "Google Drive";
    return it.url || "—";
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{admin.title}</h2>
        <p className="muted">{admin.desc} (حتى {MAX_LIBRARY_PDF_MB}MB للرفع المباشر، أو Google Drive للملفات الأكبر).</p>
      </div>

      <div className="admin-card">
        <h2>{editId ? "تعديل عنصر" : "إضافة عنصر جديد"}</h2>
        <form className="admin-form" onSubmit={submit}>
          <div className="field"><label>أيقونة (إيموجي)</label><input type="text" value={form.icon} onChange={set("icon")} placeholder={cfg.defaultIcon} /></div>
          <div className="field field--full"><label>العنوان (عربي)</label><input type="text" value={form.ar} onChange={set("ar")} required /></div>
          <div className="field field--full"><label>Title (English — optional)</label><input type="text" value={form.en} onChange={set("en")} /></div>
          <div className="field field--full"><label>الوصف (عربي)</label><textarea rows="2" value={form.arT} onChange={set("arT")} /></div>
          <div className="field field--full"><label>Description (English — optional)</label><textarea rows="2" value={form.enT} onChange={set("enT")} /></div>

          <div className="field field--full">
            <label>رفع ملف PDF</label>
            <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" onChange={onPdfFile} />
            {previewSrc && !drivePreviewId && (
              <div className="media-admin__preview">
                <a className="btn btn--gold-outline btn--sm" href={previewSrc} target="_blank" rel="noopener noreferrer">معاينة PDF ↗</a>
                {form.pdfName && <p className="muted" style={{ fontSize: ".8rem", margin: "6px 0" }}>{form.pdfName}</p>}
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={clearPdf}>إزالة الملف</button>
              </div>
            )}
          </div>

          <div className="field field--full">
            <label>أو رابط PDF / Google Drive / موقع</label>
            <input type="text" value={form.url} onChange={onUrlChange} placeholder="https://drive.google.com/... أو https://...pdf" dir="ltr" />
            {drivePreviewId && (
              <div className="media-admin__preview">
                <DriveShareHelp en={false} kind="pdf" />
                <div className="media__video library-admin__pdf-preview">
                  <iframe src={googleDrivePreviewUrl(drivePreviewId)} title="معاينة PDF" allow="autoplay" />
                </div>
                <a className="btn btn--gold-outline btn--sm" href={googleDriveViewUrl(drivePreviewId)} target="_blank" rel="noopener noreferrer">فتح في Drive ↗</a>
              </div>
            )}
          </div>

          <div className="field"><label>نص الزر (عربي)</label><input type="text" value={form.cta} onChange={set("cta")} /></div>
          <div className="field"><label>Button (English)</label><input type="text" value={form.ctaEn} onChange={set("ctaEn")} /></div>
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : admin.addBtn}</button>
            {editId && <button type="button" className="btn btn--ghost btn--sm" onClick={resetForm}>إلغاء</button>}
            <a className="btn btn--ghost btn--sm" href={"/" + admin.previewHash} target="_blank" rel="noopener noreferrer">معاينة القسم ↗</a>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>{admin.listTitle}</h2><p className="muted">{items.length} عنصرًا</p></div>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={resetAll}>مسح الكل</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>☆</th><th>العنوان</th><th>المصدر</th><th></th></tr></thead>
            <tbody>
              {!items.length ? (
                <tr><td colSpan="4" className="schedule__empty">لا توجد عناصر — أضف من النموذج أعلاه.</td></tr>
              ) : items.map((it) => (
                <tr key={it.id}>
                  <td>{it.icon || cfg.defaultIcon}</td>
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
