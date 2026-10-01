import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import Store from "../lib/store.js";
import { jsonStoreGet } from "../lib/jsonStore.js";
import { fmtNum } from "../lib/format.js";
import {
  applyAutoStats,
  loadAutoCountries,
  loadAutoStats,
  mergeAcademyStats,
  shownCountries,
  STATS_EVENT,
  STATS_STORE_KEY,
  topCountries,
} from "../lib/academyStats.js";
import { API_BASE } from "../lib/apiClient.js";
import { getSocialItems } from "../lib/socialLinks.js";
import WorldStatsMap from "./WorldStatsMap.jsx";

const STROKE = new Set(["book", "clock", "mic", "teach", "check"]);
const ICONS = {
  users: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5Z",
  man: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-6 9v-1c0-2.6 3.1-4.2 6-4.2s6 1.6 6 4.2v1Z",
  woman: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7 9 1.2-5.2A5.4 5.4 0 0 1 12 13a5.4 5.4 0 0 1 5.8 2.8L19 21H5Z",
  child: "M12 11a3.2 3.2 0 1 0-3.2-3.2A3.2 3.2 0 0 0 12 11Zm-5.5 9v-.8c0-2.3 2.6-3.7 5.5-3.7s5.5 1.4 5.5 3.7v.8Z",
  book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4M8 8h8M8 12h8",
  clock: "M12 21a9 9 0 1 1 9-9 9 9 0 0 1-9 9ZM12 7v5l3.2 2",
  check: "M12 21a9 9 0 1 1 9-9 9 9 0 0 1-9 9ZM8.8 12.2l2.2 2.2 4.4-4.6",
  mic: "M12 15a3 3 0 0 0 3-3V7a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM6 12a6 6 0 0 0 12 0M12 21v-3",
  star: "M12 3.6 14.5 9l6 .7-4.4 4.1 1.2 5.9L12 17.3 6.7 19.7l1.2-5.9L3.5 9.7l6-.7Z",
  teach: "M4 19V7l8-3 8 3v12l-8 3-8-3ZM12 7v12",
};

function StatCard({ item, en }) {
  const d = ICONS[item.icon] || ICONS.users;
  return (
    <div className="astats__card">
      <span className="astats__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill={STROKE.has(item.icon) ? "none" : "currentColor"} stroke={STROKE.has(item.icon) ? "currentColor" : "none"} strokeWidth={STROKE.has(item.icon) ? 1.7 : 0} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
      </span>
      <p className="astats__label">{en ? item.en : item.ar}</p>
      <p className="astats__num">{fmtNum(item.value, true)}</p>
    </div>
  );
}

export default function AcademyStats() {
  const { lang } = useApp();
  const en = lang === "en";
  const [stats, setStats] = useState(() => mergeAcademyStats(Store.getAcademyStats()));
  const [auto, setAuto] = useState(null);
  const [autoStats, setAutoStats] = useState(null);
  const [active, setActive] = useState(null);

  useEffect(() => {
    let alive = true;
    loadAutoCountries(API_BASE).then((a) => alive && setAuto(a)).catch(() => {});
    loadAutoStats(API_BASE).then((a) => alive && setAutoStats(a)).catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    jsonStoreGet(STATS_STORE_KEY).then((raw) => {
      if (!alive || raw == null) return;
      const next = mergeAcademyStats(raw);
      Store.saveAcademyStats(next, true);
      setStats(next);
    }).catch(() => {});
    const refresh = () => setStats(mergeAcademyStats(Store.getAcademyStats()));
    window.addEventListener(STATS_EVENT, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener(STATS_EVENT, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const shown = applyAutoStats(stats, autoStats);
  const countries = shownCountries(stats, auto);
  const ranked = topCountries(countries, 6);
  const share = getSocialItems(Store.getSettings(), { en });

  return (
    <section id="stats" className="section astats">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <span className="eyebrow">{en ? stats.eyebrowEn : stats.eyebrowAr}</span>
          <h2 className="section__title">{en ? stats.titleEn : stats.titleAr}</h2>
          <p className="section__lead">{en ? stats.leadEn : stats.leadAr}</p>
        </Reveal>
        {share.length > 0 && (
          <div className="astats__share">
            {share.map((s) => (
              <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" title={s.label} aria-label={s.label}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} /></svg>
              </a>
            ))}
            <span>{en ? "Share with us" : "شارك معنا"}</span>
          </div>
        )}

        <div className="astats__people">
          {shown.people.map((p) => <StatCard key={p.id} item={p} en={en} />)}
        </div>

        <div className="astats__world">
          <WorldStatsMap countries={countries} en={en} active={active} onActive={setActive} />
          <div className="astats__countries">
            <h3>{en ? stats.mapTitleEn : stats.mapTitleAr}</h3>
            <ol>
              {ranked.map((c, i) => (
                <li
                  key={c.code}
                  className={c.code === active ? "is-active" : ""}
                  tabIndex={0}
                  onMouseEnter={() => setActive(c.code)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(c.code)}
                  onBlur={() => setActive(null)}
                >
                  <em>{i + 1}</em>
                  <span>{en ? c.en : c.ar}</span>
                  <b>{fmtNum(c.value, true)}</b>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="astats__ops">
          {shown.ops.map((p) => <StatCard key={p.id} item={p} en={en} />)}
        </div>
      </div>
    </section>
  );
}
