import { useState } from "react";
import { googleDriveStreamCandidates } from "../lib/media.js";

export function DriveShareHelp({ en, compact, kind = "audio" }) {
  const isPdf = kind === "pdf";
  const fileLabel = en ? (isPdf ? "PDF file" : "MP3 file") : (isPdf ? "ملف PDF" : "ملف MP3");
  const actionHint = en
    ? (isPdf ? "visitors cannot read or download" : "visitors cannot listen")
    : (isPdf ? "لن يستطيع الزوار القراءة أو التحميل" : "لن يستطيع الزوار الاستماع");
  const uploadHint = en
    ? (isPdf ? "upload the PDF directly in the admin library panel instead of Drive" : "upload MP3 directly in the admin panel instead of Drive")
    : (isPdf ? "ارفع PDF مباشرة من لوحة المكتبة بدل Drive" : "ارفع MP3 مباشرة من لوحة الإدارة بدل Drive");

  if (compact) {
    return (
      <div className="media__drive-help media__drive-help--compact">
        <strong>{en ? "Sharing must be public" : "⚠️ يجب جعل الملف مشارَكًا للعامة"}</strong>
        <p>
          {en
            ? "In Google Drive: Share → Anyone with the link → Viewer. If you see «Request access», sharing is wrong."
            : "في Google Drive: مشاركة → Anyone with the link / أي شخص لديه الرابط → Viewer / مشاهد. إذا ظهر «يجب طلب الإذن» فالمشاركة غير صحيحة."}
        </p>
      </div>
    );
  }

  return (
    <div className="media__drive-help">
      <strong>{en ? "Google Drive — enable public sharing" : "Google Drive — فعّل المشاركة العامة"}</strong>
      <ol>
        <li>{en ? "Open the " + fileLabel + " in Google Drive" : "افتح " + fileLabel + " في Google Drive"}</li>
        <li>{en ? "Click Share / مشاركة" : "اضغط «مشاركة» Share"}</li>
        <li>{en ? "Choose «Anyone with the link» / «أي شخص لديه الرابط»" : "اختر «Anyone with the link» / «أي شخص لديه الرابط»"}</li>
        <li>{en ? "Role: Viewer / مشاهد (not Editor)" : "الصلاحية: Viewer / مشاهد (وليس محرّر)"}</li>
        <li>{en ? "Save, then refresh this page" : "احفظ، ثم حدّث الصفحة"}</li>
      </ol>
      <p className="media__drive-help-note">
        {en
          ? "If the box shows «Request access», " + actionHint + ". Easiest fix: " + uploadHint + "."
          : "إذا ظهر «يجب طلب الإذن بالوصول» " + actionHint + ". الأسهل: " + uploadHint + "."}
      </p>
    </div>
  );
}

export default function DriveAudioPlayer({ source, en }) {
  const candidates = googleDriveStreamCandidates(source.driveId);
  const [idx, setIdx] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  function onAudioError() {
    setReady(false);
    if (idx + 1 < candidates.length) setIdx((i) => i + 1);
    else setFailed(true);
  }

  return (
    <>
      <DriveShareHelp en={en} />

      {!failed && candidates[idx] && (
        <>
          <audio
            key={candidates[idx]}
            className="media__audio"
            controls
            preload="metadata"
            src={candidates[idx]}
            onCanPlay={() => setReady(true)}
            onError={onAudioError}
          >
            {en ? "Your browser does not support audio." : "متصفّحك لا يدعم تشغيل الصوت."}
          </audio>
          {ready && (
            <p className="media__audio-hint">{en ? "Press ▶ to listen" : "اضغط ▶ للاستماع للمحاضرة"}</p>
          )}
        </>
      )}

      {failed && (
        <p className="media__audio-err">
          {en
            ? "Audio could not load. The Drive file is probably not shared publicly — follow the steps above, or upload MP3 in admin."
            : "تعذّر تحميل الصوت — غالبًا الملف غير مشارَك للعامة. اتبع الخطوات أعلاه، أو ارفع MP3 من لوحة الإدارة."}
        </p>
      )}

      <a
        className="btn btn--gold-outline btn--sm media__open"
        href={source.viewUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {en ? "Check sharing in Google Drive ↗" : "تحقق من المشاركة في Google Drive ↗"}
      </a>
    </>
  );
}
