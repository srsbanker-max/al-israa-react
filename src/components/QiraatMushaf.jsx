import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import AyahHighlightOverlay from "./AyahHighlightOverlay.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import useAyahAudio from "../hooks/useAyahAudio.js";
import { homeText } from "../lib/homeContent.js";
import { ayahMark, unitForAyah, unitLastAyah } from "../lib/ayahTiming.js";
import {
  QIRAAT,
  SURAH_AR,
  qiraatById,
  surahsFor,
  hasSurah,
  surahAudioSrc,
  ayahClipSrc,
  loadSurahUthmani,
  loadRecitationSync,
  mushafPageSrcs,
} from "../lib/qiraatMushaf.js";

const NO_SYNC = { units: [], shapes: [] };

export default function QiraatMushaf() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();

  const [qid, setQid] = useState("hafs");
  const [surah, setSurah] = useState(1);
  const [ayah, setAyah] = useState(1);
  const [ayahs, setAyahs] = useState([]);
  const [sync, setSync] = useState(NO_SYNC);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [srcI, setSrcI] = useState(0);

  const qira = qiraatById(qid);
  const allowed = surahsFor(qira);
  const current = ayahs.find((a) => a.ayah === ayah) || ayahs[0] || null;
  const page = current?.page || 1;
  const pageSrcs = mushafPageSrcs(page);
  const pageSrc = pageSrcs[Math.min(srcI, pageSrcs.length - 1)];
  const pageAyahs = ayahs.filter((a) => a.page === page);
  const clipSrc = qira.ayahFolder ? ayahClipSrc(qira.ayahFolder, surah, ayah) : "";
  const surahSrc = surahAudioSrc(qira.server, surah);
  const units = clipSrc ? null : sync.units;
  const wholeSurah = !clipSrc && !sync.units.length;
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
    unitLast: units ? unitLastAyah(units, ayah) : ayah,
  });

  useEffect(() => {
    if (!hasSurah(qira, surah)) {
      setSurah(allowed[0] || 1);
      setAyah(1);
      setPlaying(false);
    }
  }, [qid]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr("");
    Promise.all([loadSurahUthmani(surah), loadRecitationSync(qira.moshafId, surah)])
      .then(([rows, synced]) => {
        if (!alive) return;
        setAyahs(rows);
        setSync(synced);
        setAyah((n) => (rows.some((a) => a.ayah === n) ? n : rows[0]?.ayah || 1));
        setSrcI(0);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setAyahs([]);
        setSync(NO_SYNC);
        setErr(en ? "Could not load this surah." : "تعذّر تحميل هذه السورة.");
        setLoading(false);
      });
    return () => { alive = false; };
  }, [surah, qira.moshafId, en]);

  function onSearch(e) {
    e?.preventDefault?.();
    const q = query.trim();
    if (!q) return;
    const num = Number(q);
    if (num && ayahs.some((a) => a.ayah === num)) {
      setAyah(num);
      return;
    }
    const hit = ayahs.find((a) => (a.text || "").includes(q));
    if (hit) setAyah(hit.ayah);
  }

  function onSurah(e) {
    const n = Number(e.target.value);
    setPlaying(false);
    setSurah(n);
    setAyah(1);
  }

  function onQira(e) {
    setPlaying(false);
    setQid(e.target.value);
  }

  function pickAyah(n) {
    setAyah(n);
    setPlaying(true);
  }

  return (
    <section id="qiraat" className="section qiraat">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("qiraat", "eyebrow", en, home) || (en ? "Ten qira'at mushaf" : "مصحف القراءات العشر")}</span>
          <h2 className="section__title">{homeText("qiraat", "title", en, home) || (en ? "Mushaf of the ten qira'at" : "مصحف القراءات العشر")}</h2>
          <p className="section__lead">
            {homeText("qiraat", "lead", en, home)
              || (en
                ? "Listen to the ten qira'at from trusted public recitations, while following the Madinah Mushaf page."
                : "استمع إلى روايات القراءات العشر من تلاوات موثوقة، مع متابعة صفحة مصحف المدينة.")}
          </p>
        </Reveal>

        <div className="qiraat__wrap">
          <form className="qiraat__bar" onSubmit={onSearch}>
            <label className="qiraat__field">
              <span>{en ? "Surah" : "السورة"}</span>
              <select value={surah} onChange={onSurah}>
                {allowed.map((n) => (
                  <option key={n} value={n}>{SURAH_AR[n - 1]}</option>
                ))}
              </select>
            </label>
            <label className="qiraat__field qiraat__field--grow">
              <span>{en ? "Ayah" : "الآية"}</span>
              <select value={ayah} onChange={(e) => setAyah(Number(e.target.value))}>
                {ayahs.map((a) => (
                  <option key={a.ayah} value={a.ayah}>
                    {a.text ? a.text.replace(/\s+/g, " ").slice(0, 42) : (en ? `Ayah ${a.ayah}` : `آية ${a.ayah}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="qiraat__field qiraat__field--search">
              <span>{en ? "Search" : "بحث الآيات"}</span>
              <span className="qiraat__search">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={en ? "Ayah number or word" : "رقم الآية أو كلمة"}
                />
                <button type="submit">{en ? "Find" : "بحث الآيات"}</button>
              </span>
            </label>
          </form>

          <div className="qiraat__bar qiraat__bar--audio">
            <label className="qiraat__field qiraat__field--riwayah">
              <span className="qiraat__phones" aria-hidden="true">🎧</span>
              <select value={qid} onChange={onQira} aria-label={en ? "Narration" : "الرواية"}>
                {QIRAAT.map((r) => (
                  <option key={r.id} value={r.id}>{r.ar}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="qiraat__play"
              onClick={() => setPlaying((v) => !v)}
              disabled={!current || loading}
            >
              {playing ? (en ? "Pause" : "إيقاف") : (en ? "Listen" : "استماع")}
            </button>
            <p className="qiraat__who">
              {en ? "Reciter:" : "القارئ:"} {qira.reciter}
            </p>
          </div>

          {err && <p className="qiraat__err">{err}</p>}

          <div className="qiraat__stage">
            <div className="qiraat__frame">
              {loading ? (
                <p className="qiraat__wait">{en ? "Loading…" : "جارٍ التحميل…"}</p>
              ) : (
                <div className="mushaf-hl-wrap">
                  <img
                    src={pageSrc}
                    alt={en ? `Mushaf page ${page}` : `صفحة المصحف ${page}`}
                    onError={() => setSrcI((i) => (i + 1 < pageSrcs.length ? i + 1 : i))}
                  />
                  <AyahHighlightOverlay
                    shapes={sync.shapes}
                    units={units}
                    ayah={markAyah}
                    page={page}
                    onPick={pickAyah}
                  />
                </div>
              )}
            </div>
          </div>

          {pageAyahs.length > 0 && (
            <div className="qiraat__ayahs" role="list">
              {pageAyahs.map((a) => (
                <button
                  key={a.ayah}
                  type="button"
                  className={"qiraat__aya " + ayahMark(a.ayah, markAyah, units)}
                  onClick={() => pickAyah(a.ayah)}
                >
                  <span className="qiraat__n">{a.ayah}</span>
                  {a.text}
                </button>
              ))}
            </div>
          )}

          {wholeSurah && !loading && (
            <p className="qiraat__note">
              {en
                ? "No ayah timing is published for this riwayah, so the whole surah plays without ayah-by-ayah highlighting."
                : "لا يتوفّر توقيت آيات منشور لهذه الرواية، فتُتلى السورة كاملة دون تظليل آيةً آية."}
            </p>
          )}
          <p className="qiraat__note">
            {en
              ? "Written pages: Madinah Mushaf (Hafs). Audio: the selected riwayah from MP3 Quran. The recited ayah is marked; the previous ayah is shaded."
              : "الرسم: مصحف المدينة برواية حفص. التلاوة: الرواية المختارة من موقع MP3 Quran. الآية المتلوّة معلَّمة، والسابقة مظلَّلة."}
          </p>
        </div>
      </div>
      <audio ref={audioRef} preload="none" onTimeUpdate={onTime} onEnded={onEnded} onError={onError} />
    </section>
  );
}
