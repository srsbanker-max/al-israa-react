import { useEffect, useRef, useState } from "react";
import Store from "../../lib/store.js";
import { putAudioBlob, getAudioObjectUrl, deleteAudioBlob } from "../../lib/audioStorage.js";
import { DriveShareHelp } from "../DriveAudioPlayer.jsx";
import { MEDIA_CATS, MEDIA_CAT_IDS, MEDIA_DEFAULT_ICONS, mediaCatLabel, normalizeAudioUrl, extractGoogleDriveId, googleDriveViewUrl, isGoogleDriveUrl } from "../../lib/media.js";

const EMPTY = {
  cat: "podcast",
  icon: "",
  ar: "",
  en: "",
  arT: "",
  enT: "",
  audio: "",
  audioRef: "",
  video: "",
  link: "",
};

const AUDIO_CATS = new Set(["audio", "podcast"]);
const MAX_AUDIO_MB = 22;
const MAX_AUDIO_BYTES = MAX_AUDIO_MB * 1024 * 1024;

function emptyForCat(cat) {
  return { ...EMPTY, cat, icon: MEDIA_DEFAULT_ICONS[cat] || "📻" };
}

export default function MediaPanel({ items, reload, toast }) {
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(() => emptyForCat("podcast"));
  const [editId, setEditId] = useState("");
  const [previewSrc, setPreviewSrc] = useState("");
  const audioRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    let blobUrl = "";
    let alive = true;

    async function loadPreview() {
      if (form.audioRef) {
        try {
          blobUrl = await getAudioObjectUrl(form.audioRef);
          if (alive) setPreviewSrc(blobUrl);
        } catch {
          if (alive) setPreviewSrc("");
        }
        return;
      }
      const raw = String(form.audio || "").trim();
      if (raw.startsWith("data:") || /^https?:\/\//i.test(raw)) {
        if (alive) setPreviewSrc(normalizeAudioUrl(raw));
      } else if (alive) {
        setPreviewSrc("");
      }
    }

    loadPreview();
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [form.audio, form.audioRef]);

  function pickCategory(cat) {
    setFilter(cat);
    if (!editId && cat !== "all") setForm(emptyForCat(cat));
  }

  function onAudioUrlChange(e) {
    const v = e.target.value;
    setForm((f) => ({ ...f, audio: v, audioRef: v.trim() ? "" : f.audioRef }));
  }

  async function onAudioFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const okType = file.type === "audio/mpeg" || file.type === "audio/mp3" || /\.mp3$/i.test(file.name);
    if (!okType) { toast("يرجى اختيار ملف MP3"); return; }
    if (file.size > MAX_AUDIO_BYTES) {
      toast("الملف أكبر من " + MAX_AUDIO_MB + "MB — ارفعه على استضافة والصق الرابط");
      return;
    }
    try {
      const id = "aud_" + Date.now();
      await putAudioBlob(id, file);
      const saved = editId ? items.find((m) => m.id === editId) : null;
      const oldRef = form.audioRef;
      if (oldRef && oldRef !== id && oldRef !== saved?.audioRef) {
        await deleteAudioBlob(oldRef);
      }
      setForm((f) => ({ ...f, audio: "", audioRef: id }));
      toast("تم تحميل MP3 — اضغط «نشر» لحفظ المحاضرة");
    } catch {
      toast("تعذّر حفظ الملف — جرّب رابط MP3 مباشرًا");
    }
  }

  async function clearAudio() {
    const saved = editId ? items.find((m) => m.id === editId) : null;
    if (form.audioRef && form.audioRef !== saved?.audioRef) {
      await deleteAudioBlob(form.audioRef);
    }
    setForm((f) => ({ ...f, audio: "", audioRef: "" }));
    if (audioRef.current) audioRef.current.value = "";
  }

  function submit(e) {
    e.preventDefault();
    const entry = {
      cat: form.cat,
      icon: form.icon.trim() || MEDIA_DEFAULT_ICONS[form.cat] || "📻",
      ar: form.ar.trim(),
      en: form.en.trim(),
      arT: form.arT.trim(),
      enT: form.enT.trim(),
      audio: form.audio.trim(),
      audioRef: form.audioRef || "",
      video: form.video.trim(),
      link: form.link.trim(),
    };
    if (!entry.ar) { toast("اكتب عنوان المحتوى بالعربية"); return; }
    if (entry.cat === "audio" && !entry.audio && !entry.audioRef && !entry.link) {
      toast("أضف رابط MP3 أو Google Drive أو ارفع ملفًا للمحاضرة الصوتية");
      return;
    }
    if (entry.cat === "video" && !entry.video && !entry.link) {
      toast("أضف رابط فيديو (يوتيوب أو MP4) أو رابطًا خارجيًا");
      return;
    }
    if (editId) {
      const prev = items.find((m) => m.id === editId);
      if (prev?.audioRef && prev.audioRef !== entry.audioRef) {
        deleteAudioBlob(prev.audioRef);
      }
      Store.updateMedia(editId, entry);
      toast("تم تحديث المحتوى");
    } else {
      Store.addMedia(entry);
      toast("تمت الإضافة إلى «" + mediaCatLabel(entry.cat) + "»");
    }
    resetForm(false);
    reload();
  }

  function edit(m) {
    setEditId(m.id);
    setFilter(m.cat || "all");
    setForm({
      cat: m.cat || "podcast",
      icon: m.icon || MEDIA_DEFAULT_ICONS[m.cat] || "📻",
      ar: m.ar || "",
      en: m.en || "",
      arT: m.arT || "",
      enT: m.enT || "",
      audio: m.audio || "",
      audioRef: m.audioRef || "",
      video: m.video || "",
      link: m.link || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm(clearFilter = true) {
    const cat = filter === "all" ? form.cat : filter;
    setForm(emptyForCat(cat));
    setEditId("");
    setPreviewSrc("");
    if (audioRef.current) audioRef.current.value = "";
    if (clearFilter) setFilter("all");
  }

  function cancelEdit() {
    resetForm(false);
  }

  async function remove(id) {
    if (!confirm("حذف هذا المحتوى من المركز الإعلامي؟")) return;
    const item = items.find((m) => m.id === id);
    if (item?.audioRef) await deleteAudioBlob(item.audioRef);
    Store.removeMedia(id);
    reload();
    toast("تم الحذف");
  }

  function resetAll() {
    if (!confirm("استعادة محتوى المركز الإعلامي الافتراضي؟")) return;
    Store.resetMedia();
    reload();
    toast("تمت الاستعادة");
  }

  const needsAudio = AUDIO_CATS.has(form.cat);
  const needsVideo = form.cat === "video";
  const filtered = filter === "all" ? items : items.filter((m) => m.cat === filter);
  const counts = MEDIA_CAT_IDS.reduce((acc, id) => {
    acc[id] = items.filter((m) => m.cat === id).length;
    return acc;
  }, {});

  const audioUrlValue = /^https?:\/\//i.test(form.audio) && !form.audio.startsWith("data:")
    ? form.audio
    : "";

  const drivePreviewId = extractGoogleDriveId(form.audio) || extractGoogleDriveId(form.link);

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>المركز الإعلامي</h2>
            <p className="muted">أضف محتوى في أي خانة: بودكاست، محاضرات صوتية، فيديوهات، قصص نجاح، أو مجلس ختم — يظهر مباشرةً في الموقع.</p>
          </div>
        </div>
        <div className="admin-subtabs">
          <button type="button" className={filter === "all" ? "active" : ""} onClick={() => pickCategory("all")}>
            الكل ({items.length})
          </button>
          {MEDIA_CAT_IDS.map((id) => (
            <button key={id} type="button" className={filter === id ? "active" : ""} onClick={() => pickCategory(id)}>
              {mediaCatLabel(id)} ({counts[id] || 0})
            </button>
          ))}
        </div>
      </div>

      <div className="admin-card">
        <h2>
          {editId ? "تعديل محتوى" : "إضافة محتوى جديد"}
          {filter !== "all" && !editId && <> — <span style={{ color: "var(--gold-300)" }}>{mediaCatLabel(filter)}</span></>}
        </h2>
        <form className="admin-form" onSubmit={submit}>
          <div className="field">
            <label>الخانة / التصنيف</label>
            <select
              value={form.cat}
              onChange={(e) => {
                const cat = e.target.value;
                setForm((f) => ({ ...f, cat, icon: f.icon || MEDIA_DEFAULT_ICONS[cat] || "📻" }));
              }}
            >
              {MEDIA_CAT_IDS.map((id) => (
                <option key={id} value={id}>{mediaCatLabel(id)}</option>
              ))}
            </select>
          </div>
          <div className="field"><label>أيقونة (اختياري)</label><input type="text" value={form.icon} onChange={set("icon")} placeholder={MEDIA_DEFAULT_ICONS[form.cat] || "📻"} /></div>
          <div className="field field--full"><label>العنوان (عربي)</label><input type="text" value={form.ar} onChange={set("ar")} placeholder="عنوان المحتوى" required /></div>
          <div className="field field--full"><label>العنوان (إنجليزي — اختياري)</label><input type="text" value={form.en} onChange={set("en")} placeholder="English title" /></div>
          <div className="field field--full"><label>الوصف (عربي)</label><textarea rows="2" value={form.arT} onChange={set("arT")} placeholder="وصف مختصر…" /></div>
          <div className="field field--full"><label>الوصف (إنجليزي — اختياري)</label><textarea rows="2" value={form.enT} onChange={set("enT")} placeholder="Short description…" /></div>

          {needsAudio && (
            <>
              <div className="field field--full">
                <label>{form.cat === "audio" ? "رابط MP3 (مطلوب للمحاضرة)" : "رابط MP3 (اختياري للبودكاست)"}</label>
                <input type="url" value={audioUrlValue} onChange={onAudioUrlChange} placeholder="https://example.com/audio.mp3 أو https://drive.google.com/file/d/..." dir="ltr" />
                <span className="muted" style={{ fontSize: ".8rem", marginTop: 4, display: "block" }}>
                  {"يدعم رابط MP3 مباشر أو رابط Google Drive — أو ارفع ملف MP3 (حتى " + MAX_AUDIO_MB + "MB)"}
                </span>
              </div>
              <div className="field field--full">
                <label>رفع ملف MP3</label>
                <input ref={audioRef} type="file" accept="audio/mpeg,audio/mp3,.mp3" onChange={onAudioFile} />
                {previewSrc && !drivePreviewId && (
                  <div className="media-admin__preview">
                    <audio controls preload="metadata" src={previewSrc} />
                    <p className="muted" style={{ fontSize: ".8rem", margin: "6px 0" }}>إذا سمعت الصوت هنا فسيظهر للزوار بعد «نشر».</p>
                    <button type="button" className="btn btn--gold-outline btn--sm" onClick={clearAudio}>إزالة الصوت</button>
                  </div>
                )}
                {drivePreviewId && (
                  <div className="media-admin__preview">
                    <DriveShareHelp en={false} />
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
                {!previewSrc && !drivePreviewId && (
                  <p className="muted" style={{ fontSize: ".8rem", marginTop: 6 }}>بعد إضافة الرابط أو الرفع ستظهر معاينة — تأكد من التشغيل قبل النشر.</p>
                )}
              </div>
            </>
          )}

          {needsVideo && (
            <div className="field field--full">
              <label>رابط الفيديو (يوتيوب أو MP4)</label>
              <input type="url" value={form.video} onChange={set("video")} placeholder="https://youtube.com/watch?v=... أو https://site.com/video.mp4" dir="ltr" />
            </div>
          )}

          {(form.cat === "story" || form.cat === "khatm" || form.cat === "video" || needsAudio) && (
            <div className="field field--full">
              <label>{needsAudio ? "رابط احتياطي لفتح المحاضرة (اختياري)" : "رابط خارجي (اختياري)"}</label>
              <input type="url" value={form.link} onChange={set("link")} placeholder="https://..." dir="ltr" />
              {needsAudio && (
                <span className="muted" style={{ fontSize: ".8rem", marginTop: 4, display: "block" }}>
                  يمكن لصق رابط Google Drive أو MP3 مباشر إذا فضّلت عدم الرفع من الجهاز.
                </span>
              )}
            </div>
          )}

          <button type="submit" className="btn btn--gold btn--sm">
            {editId ? "حفظ التعديل" : "نشر في «" + mediaCatLabel(form.cat) + "»"}
          </button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={cancelEdit}>إلغاء</button>}
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>المحتوى المنشور{filter !== "all" ? " — " + mediaCatLabel(filter) : ""}</h2>
            <p className="muted">{filtered.length} عنصرًا</p>
          </div>
          <button className="btn btn--gold-outline btn--sm" onClick={resetAll}>استعادة الافتراضي</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>الخانة</th><th>العنوان</th><th>المرفق</th><th></th></tr>
            </thead>
            <tbody>
              {!filtered.length ? (
                <tr><td colSpan="4" className="schedule__empty">لا يوجد محتوى في هذه الخانة — أضف من النموذج أعلاه.</td></tr>
              ) : filtered.map((m) => (
                <tr key={m.id}>
                  <td>{mediaCatLabel(m.cat)}</td>
                  <td><strong>{m.ar || m.en}</strong></td>
                  <td className="media-admin__attach">
                    {(m.audio || m.audioRef || isGoogleDriveUrl(m.link) || isGoogleDriveUrl(m.audio)) && <span title="صوت">🔊</span>}
                    {m.video && <span title="فيديو">🎬</span>}
                    {m.link && <span title="رابط">🔗</span>}
                    {!m.audio && !m.audioRef && !m.video && !m.link && !isGoogleDriveUrl(m.audio) && !isGoogleDriveUrl(m.link) && <span className="muted">—</span>}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="icon-btn" title="تعديل" onClick={() => edit(m)}>✎</button>
                    <button className="icon-btn" title="حذف" onClick={() => remove(m.id)}>✕</button>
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
