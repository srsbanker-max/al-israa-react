import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadLiveSessions } from "../lib/data.js";
import { studentLiveSessions } from "../lib/calendar.js";
import { useApp } from "../context/AppContext.jsx";
import { fmtNum } from "../lib/format.js";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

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

function DeviceCard({ session, settings, multi, liveBadge }) {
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
          <div className="device__live"><span className="dot" /> {liveBadge}</div>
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
            سيظهر هنا رابط الانضمام للحلقة المباشرة (زووم أو واتساب) فور إضافته من لوحة الإدارة.
          </p>
        )}
      </div>
    </div>
  );
}

export default function Online({ settings }) {
  const { me, lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const o = home.online || {};
  const features = Array.isArray(o.features) ? o.features : [];
  const s = settings || Store.getSettings();
  const [live, setLive] = useState([]);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadLiveSessions().then((d) => { if (alive) setLive(Array.isArray(d) ? d : []); });
    refresh();
    const onFocus = () => refresh();
    const onStorage = (e) => { if (e.key === Store.KEYS.live || e.key === Store.KEYS.schedule) refresh(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    const t = setInterval(refresh, 30000);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      clearInterval(t);
    };
  }, []);

  const genderOk = (e) => !me || !me.gender || !e.gender || e.gender === me.gender;
  const visibleLive = live.filter(genderOk);
  const teacherLive = me && me.supervisor
    ? studentLiveSessions(live, { supervisor: me.supervisor, gender: me.gender })
    : [];
  const displayLive = me && me.supervisor ? teacherLive : visibleLive;

  // إن لم يضِف المدير/المعلّم حلقات، نعرض بطاقة واحدة من الإعدادات (للزائر أو طالب بلا معلّم معيّن).
  const sessions = displayLive.length
    ? displayLive
    : (me && me.supervisor
      ? []
      : [{ id: "default", title: s.liveTitle, topic: s.liveTopic, teacher: s.liveTeacher, link: s.liveLink }]);
  const multi = sessions.length > 1;

  return (
    <section id="online" className="section online">
      <div className="container online__grid">
        <Reveal className="online__content">
          <span className="eyebrow">{homeText("online", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("online", "title", en, home)}</h2>
          <p className="section__lead">{homeText("online", "lead", en, home)}</p>
          <div className="features">
            {features.map((f) => (
              <div className="feature" key={f.id || f.h}>
                <span className="feature__dot" />
                <div><h4>{en ? (f.hEn || f.h) : f.h}</h4><p>{en ? (f.pEn || f.p) : f.p}</p></div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal className="online__visual">
          {multi && <h3 className="online__lives-title">{homeText("online", "livesTitle", en, home) + " (" + fmtNum(sessions.length, en) + ")"}</h3>}
          {!sessions.length ? (
            <p className="live-join__note live-join__note--muted">
              {me && me.supervisor
                ? (en ? "Your teacher's live sessions will appear here once added." : "ستظهر هنا لقاءات معلّمك فور إضافتها.")
                : (en ? "Live sessions will appear here soon." : "ستظهر الحلقات المباشرة هنا قريبًا.")}
            </p>
          ) : (
            <div className={"online__lives" + (multi ? " is-multi" : "")}>
              {sessions.map((session) => (
                <DeviceCard key={session.id} session={session} settings={s} multi={multi} liveBadge={homeText("online", "liveBadge", en, home)} />
              ))}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
