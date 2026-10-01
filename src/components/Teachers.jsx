import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadSupervisors } from "../lib/data.js";
import { formatTeacherMetaLine } from "../lib/teacherMeta.js";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

/**
 * قسم المعلّمين في الصفحة الرئيسية:
 * الأولوية لسجل المعلّمين المعتمدين من لوحة الإدارة،
 * وإن لم يوجد أحد يُعرض محتوى «محتوى الموقع» كاحتياطي.
 */
export default function Teachers() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const t = home.teachers || {};
  const fallbackItems = Array.isArray(t.items) ? t.items : [];
  const [supervisors, setSupervisors] = useState([]);
  const [avatarTick, setAvatarTick] = useState(0);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const list = await loadSupervisors();
        if (alive) setSupervisors(Array.isArray(list) ? list : []);
      } catch (_) {
        if (alive) setSupervisors(Store.getApprovedSupervisors());
      }
      if (alive) setAvatarTick((n) => n + 1);
    };
    refresh();
    const onUp = () => refresh();
    window.addEventListener("israa-supervisors-update", onUp);
    window.addEventListener("focus", onUp);
    const onStorage = (e) => {
      if (e.key === "israa_supervisors" || e.key === "israa_avatars") onUp();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      alive = false;
      window.removeEventListener("israa-supervisors-update", onUp);
      window.removeEventListener("focus", onUp);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const roster = useMemo(() => {
    const approved = (supervisors || []).filter(
      (s) => Store.isSupervisorApproved(s) && s.active !== false && (s.name || "").trim()
    );
    if (approved.length) {
      return approved.map((s) => {
        const av = s.id ? Store.getAvatar(s.id) : "";
        const meta = formatTeacherMetaLine(s);
        return {
          id: s.id || s.name,
          name: s.name,
          role: meta || s.role || (en ? "Teacher" : "معلّم/ة"),
          bio: s.specialty
            ? (en ? `Specialty: ${s.specialty}` : `التخصص: ${s.specialty}`)
            : (s.programs && s.programs.length
              ? (Array.isArray(s.programs) ? s.programs.join(" · ") : String(s.programs))
              : ""),
          avatarImg: av || "",
          avatar: (s.name || "؟").trim().charAt(0),
        };
      });
    }
    return fallbackItems.map((teacher) => ({
      id: teacher.id || teacher.name,
      name: en ? (teacher.nameEn || teacher.name) : teacher.name,
      role: en ? (teacher.roleEn || teacher.role) : teacher.role,
      bio: en ? (teacher.bioEn || teacher.bio) : teacher.bio,
      avatarImg: "",
      avatar: teacher.avatar || (teacher.name || "؟").trim().charAt(0),
    }));
  }, [supervisors, fallbackItems, en, avatarTick]);

  return (
    <section id="teachers" className="section teachers">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("teachers", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("teachers", "title", en, home)}</h2>
          <p className="section__lead">{homeText("teachers", "lead", en, home)}</p>
        </Reveal>
        <div className="teachers__grid">
          {!roster.length ? (
            <p className="schedule__empty">
              {en ? "Teachers will appear here after approval." : "سيظهر المعلّمون هنا بعد اعتمادهم من الإدارة."}
            </p>
          ) : roster.map((teacher) => (
            <Reveal as="article" className="teacher" key={teacher.id || teacher.name}>
              <div className="teacher__avatar">
                {teacher.avatarImg
                  ? <img src={teacher.avatarImg} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                  : (teacher.avatar || (teacher.name || "؟").trim().charAt(0))}
              </div>
              <h3 className="teacher__name">{teacher.name}</h3>
              <p className="teacher__role">{teacher.role}</p>
              {teacher.bio ? <p className="teacher__bio">{teacher.bio}</p> : null}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
