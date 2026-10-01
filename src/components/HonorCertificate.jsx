import { forwardRef } from "react";

/* زاوية زخرفية (كحلي + ذهبي) — تُدار حسب موضع الزاوية */
function Corner({ pos }) {
  return (
    <span className={"hcert__corner hcert__corner--" + pos} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points="0,0 100,0 0,100" fill="#caa23f" />
        <polygon points="0,0 84,0 0,84" fill="#1f3a5f" />
        <polygon points="0,0 58,0 0,58" fill="#2a4d7a" />
      </svg>
    </span>
  );
}

/* وسام ذهبي (روزيت) كما في الشهادة المرفقة */
function Rosette() {
  return (
    <svg className="hcert__rosette" viewBox="0 0 120 150" aria-hidden="true">
      <path d="M44 78 L30 140 L52 126 L60 148 L68 126 L90 140 L76 78 Z" fill="#1f3a5f" />
      <path d="M48 82 L40 132 L54 122 L60 138 L66 122 L80 132 L72 82 Z" fill="#caa23f" />
      <g>
        {Array.from({ length: 16 }).map((_, i) => (
          <rect key={i} x="58" y="6" width="4" height="20" rx="2" fill="#e9c65a"
            transform={`rotate(${i * 22.5} 60 50)`} />
        ))}
      </g>
      <circle cx="60" cy="50" r="34" fill="#caa23f" />
      <circle cx="60" cy="50" r="34" fill="none" stroke="#a9842c" strokeWidth="2" />
      <circle cx="60" cy="50" r="25" fill="#e9c65a" />
      <circle cx="60" cy="50" r="25" fill="none" stroke="#b9912f" strokeWidth="1.5" />
      <path d="M60 34 l4.6 9.6 10.4 1.4 -7.6 7.2 1.9 10.4 -9.3 -5 -9.3 5 1.9 -10.4 -7.6 -7.2 10.4 -1.4 Z"
        fill="#fff8e6" stroke="#b9912f" strokeWidth="1" />
    </svg>
  );
}

/* شهادة شكر وتقدير — تُعرض على لوحة الشرف وتُطبع PDF */
const HonorCertificate = forwardRef(function HonorCertificate({ honor, settings, full = false }, ref) {
  const h = honor || {};
  const academy = (settings && settings.academyName) || "أكاديمية و مقرأة الإسراء العالمية";
  const logo = "/assets/logo.png";

  // شهادة مرفوعة كصورة جاهزة
  if (h.image) {
    return (
      <div className="hcert hcert--img" ref={ref}>
        <img src={h.image} alt={"شهادة " + (h.name || "")} />
      </div>
    );
  }

  const female = h.gender === "female";
  const titleWord = (h.title || "").trim() || (female ? "الطالبة" : "الطالب");
  const teacherLabel = female ? "معلّمة الحلقة" : "معلّم الحلقة";

  return (
    <div className={"hcert" + (full ? " hcert--full" : "")} ref={ref}>
      <Corner pos="tl" />
      <Corner pos="tr" />
      <Corner pos="bl" />
      <Corner pos="br" />

      <img className="hcert__logo" src={logo} alt="" />

      <div className="hcert__inner">
        <h3 className="hcert__title">شهادة شكر وتقدير</h3>
        <p className="hcert__congrat">تهنّئ {academy}</p>
        <p className="hcert__name"><span className="hcert__word">{titleWord}:</span> {h.name || "—"}</p>
        {h.studentNo && <p className="hcert__no">رقم الطالب: <b>{h.studentNo}</b></p>}
        {h.program && <p className="hcert__prog">{h.program}</p>}
        <p className="hcert__body">{h.body || ""}</p>
        {h.date && <p className="hcert__date">{h.date}</p>}

        <div className="hcert__foot">
          <div className="hcert__sign">
            <span className="hcert__sign-name">{h.teacher || "\u00A0"}</span>
            <span className="hcert__sign-line" />
            <span className="hcert__sign-role">{teacherLabel}</span>
          </div>
          <div className="hcert__medal"><Rosette /></div>
          <div className="hcert__sign">
            <span className="hcert__sign-name">{"\u00A0"}</span>
            <span className="hcert__sign-line" />
            <span className="hcert__sign-role">الإدارة</span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default HonorCertificate;
