import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadLiveSessions } from "../lib/data.js";
import { useApp } from "../context/AppContext.jsx";

const FEATURES = [
  { h: "جلسات مباشرة فردية", hEn: "Live one-on-one sessions", p: "تركيزٌ كاملٌ على الطالب لتحقيق أسرع تقدّم.", pEn: "Full focus on the student for the fastest progress." },
  { h: "مواعيد مرنة", hEn: "Flexible timing", p: "اختر الأوقات التي تناسب جدولك من أي مكان.", pEn: "Choose times that fit your schedule from anywhere." },
  { h: "متابعة وتقارير", hEn: "Follow-up & reports", p: "تقارير دوريّة توثّق مستواك وتطوّرك أولًا بأول.", pEn: "Periodic reports that document your level and progress." },
  { h: "منصة آمنة وسهلة", hEn: "Safe & easy platform", p: "تجربةٌ سلسةٌ على الحاسوب والجوال دون تعقيد.", pEn: "A smooth experience on desktop and mobile, hassle-free." },
];

// واتساب: حوّل رقم الهاتف إلى رابط wa.me إن لم يكن الرابط مكتملًا.
function normalizeLink(raw) {
  const v = String(raw || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^wa\.me|^api\.whatsapp/i.test(v)) return "https://" + v;
  const digits = v.replace(/[^\d]/g, "");
  if (digits) return "https://wa.me/" + digits;
  return v;
}
const isWhatsapp = (url) => /wa\.me|whatsapp/i.test(url);
const isZoom = (url) => /zoom\.us|zoom\.com/i.test(url);

function DeviceCard({ session, settings, multi }) {
  const link = normalizeLink(session.link || settings.liveLink);
  const label = (settings.liveLabel || "").trim() || "انضم للحلقة المباشرة";
  const note = (settings.liveNote || "").trim();
  const icon = link && isWhatsapp(link) ? "💬" : link && isZoom(link) ? "🎥" : "🔴";
  const title = (session.title || "").trim();
  const topic = (session.topic || "").trim();
  const teacher = (session.teacher || "").trim();
  const time = (session.time || "").trim();

  return (
    <div className={"live-card" + (multi ? " live-card--multi" : "")}>
      <div className="device" aria-hidden="true">
        <div className="device__bar"><span /><span /><span /></div>
        <div className="device__screen">
          <img src="/assets/logo.png" alt="" className="device__logo" />
          <div className="device__live"><span className="dot" /> حلقة مباشرة الآن</div>
          {time && <div className="device__time">🕒 {time}</div>}
          {title && <div className="device__title">{title}</div>}
          {topic && <div className="device__topic">{topic}</div>}
          {teacher && <div className="device__teacher"><span className="device__teacher-ic">👤</span> {teacher}</div>}
          <div className="device__wave"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
      </div>
      <div className="live-join">
        {link ? (
          <>
            <a className="btn btn--gold live-join__btn" href={link} target="_blank" rel="noopener noreferrer">
              <span className="live-join__ic">{icon}</span> {label}
            </a>
            {note && <p className="live-join__note">{note}</p>}
          </>
        ) : (
          <p className="live-join__note live-join__note--muted">
            سيظهر هنا رابط الانضمام للحلقة المباشرة (زووم / واتساب) فور إضافته من لوحة الإدارة.
          </p>
        )}
      </div>
    </div>
  );
}

export default function Online({ settings }) {
  const { me, lang } = useApp();
  const en = lang === "en";
  const s = settings || Store.getSettings();
  const [live, setLive] = useState([]);

  useEffect(() => {
    let alive = true;
    loadLiveSessions().then((d) => { if (alive) setLive(Array.isArray(d) ? d : []); });
    return () => { alive = false; };
  }, []);

  // إخفاء حلقات الجنس المخالف عن المستخدم المسجَّل (للزائر تظهر الكل).
  const visibleLive = live.filter((e) => !me || !me.gender || !e.gender || e.gender === me.gender);

  // إن لم يضِف المدير حلقات، نعرض بطاقة واحدة من الإعدادات (قابلة للتعديل).
  const sessions = visibleLive.length
    ? visibleLive
    : [{ id: "default", title: s.liveTitle, topic: s.liveTopic, teacher: s.liveTeacher, link: s.liveLink }];
  const multi = sessions.length > 1;

  return (
    <section id="online" className="section online">
      <div className="container online__grid">
        <Reveal className="online__content">
          <span className="eyebrow">{en ? "Online learning" : "التعلّم عن بُعد"}</span>
          <h2 className="section__title">{en ? "Your Quran circles wherever you are" : "حلقاتك القرآنية أينما كنت"}</h2>
          <p className="section__lead">{en ? "An integrated platform for live, face-to-face learning with your teacher, in high quality and with flexible timing." : "منصّةٌ متكاملةٌ تتيح لك التعلّم المباشر مع معلّمك وجهًا لوجه، بجودةٍ عاليةٍ ومرونةٍ في المواعيد."}</p>
          <div className="features">
            {FEATURES.map((f) => (
              <div className="feature" key={f.h}>
                <span className="feature__dot" />
                <div><h4>{en ? f.hEn : f.h}</h4><p>{en ? f.pEn : f.p}</p></div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal className="online__visual">
          {multi && <h3 className="online__lives-title">{(en ? "Live sessions" : "الحلقات المباشرة") + " (" + sessions.length + ")"}</h3>}
          <div className={"online__lives" + (multi ? " is-multi" : "")}>
            {sessions.map((session) => (
              <DeviceCard key={session.id} session={session} settings={s} multi={multi} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
