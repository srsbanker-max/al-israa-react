import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import useAyahAudio from "../hooks/useAyahAudio.js";
import { homeText } from "../lib/homeContent.js";
import { ayahMark, unitForAyah, unitLastAyah } from "../lib/ayahTiming.js";
import { MUSHAF_PAGES } from "../lib/mushafPlayer.js";
import {
  SURAH_AR,
  surahsFor,
  hasSurah,
  surahAudioSrc,
  ayahClipSrc,
  loadSurahUthmani,
  loadPageUthmani,
  loadRecitationSync,
} from "../lib/qiraatMushaf.js";
import { UTHMANI_RIWAYAT, uthmaniById, hasAudio } from "../lib/uthmaniMushaf.js";

export default function UthmaniMushaf() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();

  const [view, setView] = useState("hub");
  const [qid, setQid] = useState("hafs");
  const [surah, setSurah] = useState(1);
  const [ayah, setAyah] = useState(1);
  const [page, setPage] = useState(1);
  const [ayahs, setAyahs] = useState([]);
  const [pageAyahs, setPageAyahs] = useState([]);
  const [syncUnits, setSyncUnits] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const riwayah = uthmaniById(qid);
  const allowed = surahsFor(riwayah);
  const displayAyahs = pageAyahs.filter((a) => a.surah === surah);
  const canListen = hasAudio(riwayah) && hasSurah(riwayah, surah);
  const clipSrc = canListen && riwayah.ayahFolder ? ayahClipSrc(riwayah.ayahFolder, surah, ayah) : "";
  const surahSrc = canListen ? surahAudioSrc(riwayah.server, surah) : "";
  const units = clipSrc ? null : syncUnits;
  const wholeSurah = canListen && !clipSrc && !syncUnits.length;
  const tRow = useMemo(() => (units ? unitForAyah(units, ayah) : null), [units, ayah]);
  const markAyah = wholeSurah && playing ? 0 : ayah;

  const { audioRef, onTime, onEnded, onError } = useAyahAudio({
    playing,
    ayah,
    clipSrc,
    surahSrc,
    tRow,
    ayahs,
    setAyah,
    setPlaying,
    enabled: canListen,
    unitLast: units ? unitLastAyah(units, ayah) : ayah,
  });

  useEffect(() => {
    if (!hasSurah(riwayah, surah) && allowed[0]) {
      setSurah(allowed[0]);
      setAyah(1);
      setPlaying(false);
    }
  }, [qid]);

  useEffect(() => {
    if (view !== "read") return;
    let alive = true;
    setLoading(true);
    setErr("");
    Promise.all([
      loadSurahUthmani(surah),
      riwayah.moshafId ? loadRecitationSync(riwayah.moshafId, surah) : Promise.resolve({ units: [] }),
    ])
      .then(([rows, synced]) => {
        if (!alive) return;
        setAyahs(rows);
        setSyncUnits(synced.units);
        const firstPage = rows[0]?.page || 1;
        setPage((p) => (rows.some((a) => a.page === p) ? p : firstPage));
        setAyah((n) => (rows.some((a) => a.ayah === n) ? n : rows[0]?.ayah || 1));
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setAyahs([]);
        setSyncUnits([]);
        setErr(en ? "Could not load this surah." : "تعذّر تحميل هذه السورة.");
        setLoading(false);
      });
    return () => { alive = false; };
  }, [view, surah, riwayah.moshafId, en]);

  useEffect(() => {
    if (view !== "read") return;
    let alive = true;
    loadPageUthmani(page)
      .then((rows) => { if (alive) setPageAyahs(rows); })
      .catch(() => { if (alive) setPageAyahs([]); });
    return () => { alive = false; };
  }, [view, page]);

  useEffect(() => {
    const hit = ayahs.find((a) => a.ayah === ayah);
    if (hit?.page && hit.page !== page) setPage(hit.page);
  }, [ayah]);

  function openSurah(n) {
    setSurah(n);
    setAyah(1);
    setPlaying(false);
    setView("read");
  }

  function jumpPage(delta) {
    setPlaying(false);
    setPage((p) => Math.min(MUSHAF_PAGES, Math.max(1, p + delta)));
  }

  function pickAyah(n) {
    setAyah(n);
    if (canListen) setPlaying(true);
  }

  const surahTitle = SURAH_AR[surah - 1] || "";
  const leafAyahs = displayAyahs.length ? displayAyahs : ayahs.slice(0, 8);

  return (
    <section id="uthmani" className="section uthmani">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("uthmani", "eyebrow", en, home) || (en ? "Uthmani mushaf" : "المصحف العثماني")}</span>
          <h2 className="section__title">{homeText("uthmani", "title", en, home) || (en ? "Uthmani mushaf with the qira'at" : "المصحف العثماني بالقراءات")}</h2>
          <p className="section__lead">
            {homeText("uthmani", "lead", en, home)
              || (en
                ? "Read the Uthmani rasm from a trusted edition, then listen where a public recitation of the riwayah is available."
                : "اقرأ الرسم العثماني من طبعة موثوقة، واستمع حيث تتوفّر تلاوة معلنة للرواية.")}
          </p>
        </Reveal>

        {view === "hub" ? (
          <div className="uthmani__hub">
            <aside className="uthmani__side" aria-label={en ? "Narrations" : "الروايات"}>
              <h3>{en ? "Qira'at and riwayat" : "القراءات والروايات"}</h3>
              {UTHMANI_RIWAYAT.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={"uthmani__riw" + (r.id === qid ? " is-on" : "")}
                  onClick={() => { setQid(r.id); setPlaying(false); }}
                >
                  {r.ar}
                  {hasAudio(r) ? "" : (en ? " (text)" : " (نص)")}
                </button>
              ))}
            </aside>
            <div className="uthmani__index">
              <p className="uthmani__index-head">
                {en ? `Surah index — ${riwayah.ar}` : `فهرس السور برواية ${riwayah.ar}`}
              </p>
              <div className="uthmani__grid">
                {allowed.map((n) => (
                  <button key={n} type="button" className="uthmani__sura" onClick={() => openSurah(n)}>
                    {SURAH_AR[n - 1]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="uthmani__read">
            <div className="uthmani__controls">
              <button type="button" className="uthmani__back" onClick={() => { setPlaying(false); setView("hub"); }}>
                {en ? "← All surahs" : "فهرس السور ←"}
              </button>
              <label>
                {en ? "Narration" : "الرواية"}
                <select value={qid} onChange={(e) => { setQid(e.target.value); setPlaying(false); }}>
                  {UTHMANI_RIWAYAT.map((r) => (
                    <option key={r.id} value={r.id}>{r.ar}</option>
                  ))}
                </select>
              </label>
              <label>
                {en ? "Surah" : "السورة"}
                <select value={surah} onChange={(e) => { setSurah(Number(e.target.value)); setAyah(1); setPlaying(false); }}>
                  {allowed.map((n) => (
                    <option key={n} value={n}>{n} — {SURAH_AR[n - 1]}</option>
                  ))}
                </select>
              </label>
              <label>
                {en ? "Ayah" : "الآية"}
                <select value={ayah} onChange={(e) => setAyah(Number(e.target.value))}>
                  {ayahs.map((a) => (
                    <option key={a.ayah} value={a.ayah}>{a.ayah}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="uthmani__play"
                disabled={!canListen || loading}
                onClick={() => setPlaying((v) => !v)}
              >
                {playing ? (en ? "Pause" : "إيقاف") : (en ? "Listen" : "استماع")}
              </button>
              {riwayah.reciter && <p className="uthmani__who">{en ? "Reciter:" : "القارئ:"} {riwayah.reciter}</p>}
              {wholeSurah && !loading && (
                <p className="uthmani__who">
                  {en ? "Whole-surah recitation (no published ayah timing)." : "تلاوة السورة كاملة (لا يتوفّر توقيت آيات منشور)."}
                </p>
              )}
            </div>

            <div className="uthmani__sheet">
              <div className="uthmani__pager">
                <button type="button" onClick={() => jumpPage(1)} disabled={page >= MUSHAF_PAGES}>{en ? "Next" : "التالي"}</button>
                <span>{en ? `Page ${page}` : `الصفحة ${page}`}</span>
                <button type="button" onClick={() => jumpPage(-1)} disabled={page <= 1}>{en ? "Prev" : "السابق"}</button>
              </div>

              {err && <p className="uthmani__err">{err}</p>}

              <div className="uthmani__leaf">
                <div className="uthmani__medallion">
                  <p className="uthmani__sura-name">{en ? `Surah ${surahTitle}` : `سورة ${surahTitle}`}</p>
                  <div className="uthmani__circle">
                    {loading ? (
                      <p>{en ? "Loading…" : "جارٍ التحميل…"}</p>
                    ) : (
                      leafAyahs.map((a) => (
                        <button
                          key={a.ayah}
                          type="button"
                          className={"uthmani__aya " + ayahMark(a.ayah, markAyah, units)}
                          onClick={() => pickAyah(a.ayah)}
                        >
                          {a.text}
                          <span className="uthmani__ayah-n">{a.ayah}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="uthmani__note">
          {en
            ? "Uthmani text: Tanzil / AlQuran Cloud (Hafs rasm of the Madinah mushaf). Audio: MP3 Quran when a recitation of that riwayah is published. The recited ayah is marked; the previous ayah is shaded."
            : "النص العثماني: طبعة تنزيل عبر AlQuran Cloud (رسم مصحف المدينة برواية حفص). التلاوة: موقع MP3 Quran حيث نُشرت الرواية. الآية المتلوّة معلَّمة، والسابقة مظلَّلة."}
        </p>
      </div>
      <audio ref={audioRef} preload="none" onTimeUpdate={onTime} onEnded={onEnded} onError={onError} />
    </section>
  );
}
