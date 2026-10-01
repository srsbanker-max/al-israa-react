import { useState } from "react";
import Store from "../../lib/store.js";

/* قيم قالب الشهادة الافتراضية من الإعدادات */
export function certDefaults(s = Store.getSettings()) {
  return {
    academyName: s.academyName || "أكاديمية و مقرأة الإسراء العالمية",
    academySub: s.certAcademySub ?? "لتعليم وتحفيظ القرآن الكريم",
    title: s.certTitle ?? "",
    leadSuffix: s.certLeadSuffix ?? "بتقديرٍ واعتزازٍ بأن الأخ/ت:",
    achievementLabel: s.certAchievementLabel ?? "قد أتمَّ وسردَ الجزء:",
    gradeLabel: s.certGradeLabel ?? "بتقديرٍ:",
    bodyText: s.certBodyText ?? "",
    signLabel: s.certSignLabel ?? "المعلّم/ة:",
    sealLabel: s.certSealLabel ?? "الختم:",
  };
}

/* تحويل بيانات النموذج إلى خيارات issueCertificate */
export function buildCertOpts(f) {
  return {
    name: f.name,
    studentNo: f.studentNo || "",
    region: f.region,
    juzText: f.juzText,
    grade: f.grade,
    supervisor: f.supervisor,
    program: f.program || "",
    academyName: f.academyName,
    academySub: f.academySub,
    title: f.title,
    leadSuffix: f.leadSuffix,
    achievementLabel: f.achievementLabel,
    gradeLabel: f.gradeLabel,
    bodyText: f.bodyText,
    signLabel: f.signLabel,
    sealLabel: f.sealLabel,
    hijri: { d: f.hd, m: f.hm, y: f.hy },
    greg: { d: f.gd, m: f.gm, y: f.gy },
  };
}

/* نموذج إصدار/تعديل الشهادة الرسمية */
export default function CertModal({ form, setForm, onSubmit, onClose, title = "بيانات الشهادة", submitLabel = "🏅 معاينة وطباعة الشهادة" }) {
  const [showTpl, setShowTpl] = useState(false);
  if (!form) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="cert-modal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cert-modal__box">
        <div className="cert-modal__head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <p className="muted">يمكنك تعديل أي حقل قبل الإصدار. اضغط «تعديل نص الشهادة» لتغيير العنوان والعبارات.</p>
        <div className="admin-form">
          <div className="field"><label>اسم الطالب/ة</label><input type="text" value={form.name} onChange={set("name")} /></div>
          <div className="field"><label>رقم الطالب</label><input type="text" inputMode="numeric" placeholder="يُملأ تلقائيًا من ملف الطالب" value={form.studentNo || ""} onChange={set("studentNo")} /></div>
          <div className="field"><label>المنطقة / الدولة</label><input type="text" placeholder="مثال: فلسطين - الخليل" value={form.region} onChange={set("region")} /></div>
          <div className="field"><label>التقدير</label><input type="text" placeholder="ممتاز" value={form.grade} onChange={set("grade")} /></div>
          <div className="field field--full"><label>الجزء المسرود</label><input type="text" placeholder="مثال: التاسع والعشرون والثلاثون" value={form.juzText} onChange={set("juzText")} /></div>
          <div className="field field--full"><label>المعلّم/ة</label><input type="text" value={form.supervisor} onChange={set("supervisor")} /></div>
          <div className="field field--full"><label>التاريخ الهجري (يوم / شهر / سنة)</label>
            <div className="cert-date">
              <input type="text" value={form.hd} onChange={set("hd")} placeholder="يوم" />
              <input type="text" value={form.hm} onChange={set("hm")} placeholder="شهر" />
              <input type="text" value={form.hy} onChange={set("hy")} placeholder="سنة" />
              <span>هـ</span>
            </div>
          </div>
          <div className="field field--full"><label>التاريخ الميلادي (يوم / شهر / سنة)</label>
            <div className="cert-date">
              <input type="text" value={form.gd} onChange={set("gd")} placeholder="يوم" />
              <input type="text" value={form.gm} onChange={set("gm")} placeholder="شهر" />
              <input type="text" value={form.gy} onChange={set("gy")} placeholder="سنة" />
              <span>م</span>
            </div>
          </div>
        </div>

        <button type="button" className="btn btn--gold-outline btn--sm" style={{ marginTop: 4 }} onClick={() => setShowTpl((v) => !v)}>
          {showTpl ? "▴ إخفاء نص الشهادة" : "▾ تعديل نص الشهادة (العنوان والعبارات)"}
        </button>

        {showTpl && (
          <div className="admin-form" style={{ marginTop: 12 }}>
            <div className="field field--full"><label>عنوان إضافي تحت الترويسة (اختياري)</label><input type="text" placeholder="مثال: شهادة إتمام حفظ" value={form.title} onChange={set("title")} /></div>
            <div className="field"><label>اسم المقرأة</label><input type="text" value={form.academyName} onChange={set("academyName")} /></div>
            <div className="field"><label>وصف المقرأة</label><input type="text" value={form.academySub} onChange={set("academySub")} /></div>
            <div className="field field--full"><label>عبارة التقديم (بعد اسم المقرأة)</label><input type="text" value={form.leadSuffix} onChange={set("leadSuffix")} /></div>
            <div className="field"><label>عبارة الإنجاز</label><input type="text" value={form.achievementLabel} onChange={set("achievementLabel")} /></div>
            <div className="field"><label>عبارة التقدير</label><input type="text" value={form.gradeLabel} onChange={set("gradeLabel")} /></div>
            <div className="field field--full"><label>متن الشهادة (كل سطر فقرة)</label><textarea rows="4" value={form.bodyText} onChange={set("bodyText")} /></div>
            <div className="field"><label>عنوان التوقيع</label><input type="text" value={form.signLabel} onChange={set("signLabel")} /></div>
            <div className="field"><label>عنوان الختم</label><input type="text" value={form.sealLabel} onChange={set("sealLabel")} /></div>
          </div>
        )}

        <div className="cert-modal__foot">
          <button className="btn btn--gold-outline btn--sm" onClick={onClose}>إلغاء</button>
          <button className="btn btn--gold btn--sm" onClick={onSubmit}>{submitLabel}</button>
        </div>
      </div>
    </div>
  );
}
