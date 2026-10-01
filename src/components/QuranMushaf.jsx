import { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import AyahHighlightOverlay from "./AyahHighlightOverlay.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import useAyahAudio from "../hooks/useAyahAudio.js";
import { homeText } from "../lib/homeContent.js";
import {
  MUSHAF_PAGES,
  SURAH_AR,
  RECITERS,
  mushafPageSrcs,
} from "../lib/mushafPlayer.js";
import {
  QIRAAT,
  qiraatById,
  hasSurah,
  surahAudioSrc,
  ayahClipSrc,
  loadRecitationSync,
  stripBasmala,
} from "../lib/qiraatMushaf.js";
import { HAFS_PAGE_MOSHAF, ayahMark, unitForAyah, unitLastAyah } from "../lib/ayahTiming.js";

async function loadPageAyahs(page) {
  const res = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`);
  if (!res.ok) throw new Error("page");
  const json = await res.json();
  const ayahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
  return ayahs.map((a) => ({
    surah: a.surah?.number || 1,
    ayah: a.numberInSurah || 1,
    text: stripBasmala(a.text, a.surah?.number, a.numberInSurah),
  }));
}

async function surahStartPage(surah) {
  const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:1`);
  if (!res.ok) return 1;
  const json = await res.json();
  return Number(json?.data?.page) || 1;
}

function recitersOf(riwayahId) {
  if (riwayahId === "hafs") {
    return RECITERS.map((r) => ({ ...r, moshafId: HAFS_PAGE_MOSHAF, server: "" }));
  }
  const q = qiraatById(riwayahId);
  return [{
    id: q.id,
    ar: q.reciter,
    riwayah: q.id,
    folder: q.ayahFolder || "",
    server: q.server || "",
    moshafId: q.moshafId,
  }];
}

export default function QuranMushaf() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();

  const [page, setPage] = useState(1);
  const [riwayah, setRiwayah] = useState("hafs");
  const [reciterId, setReciterId] = useState("alafasy");
  const [ayahs, setAyahs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [repeat, setRepeat] = useState(1);
  const [left, setLeft] = useState(1);
  const [pageRepeat, setPageRepeat] = useState(1);
  const [pageLeft, setPageLeft] = useState(1);
  const [srcI, setSrcI] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [syncBy, setSyncBy] = useState({});
  const [replay, setReplay] = useState(0);

  const qira = qiraatById(riwayah);
  const reciters = recitersOf(riwayah);
  const reciter = reciters.find((r) => r.id === reciterId) || reciters[0] || RECITERS[0];
  const current = ayahs[idx] || null;
  const surahAllowed = !current || hasSurah(qira, current.surah);
  const clipSrc = reciter?.folder && current ? ayahClipSrc(reciter.folder, current.surah, current.ayah) : "";
  const surahSrc = reciter?.server && current ? surahAudioSrc(reciter.server, current.surah) : "";
  const sync = current ? syncBy[current.surah] : null;
  const units = clipSrc ? null : sync?.units || [];
  const wholeSurah = Boolean(!clipSrc && surahSrc && sync && !sync.units.length);
  const tRow = useMemo(
    () => (units && current ? unitForAyah(units, current.ayah) : null),
    [units, current],
  );
  const unitLast = current ? (units ? unitLastAyah(units, current.ayah) : current.ayah) : 0;
  const markAyah = wholeSurah && playing ? 0 : current?.ayah || 0;
  const canPlay = Boolean(current && surahAllowed && (clipSrc || (surahSrc && sync)));

  const idxRef = useRef(0);
  const leftRef = useRef(1);
  const repeatRef = useRef(1);
  const pageLeftRef = useRef(1);
  const pageRepeatRef = useRef(1);
  const pageRef = useRef(1);
  const ayahsRef = useRef([]);
  const unitLastRef = useRef(0);
  idxRef.current = idx;
  ayahsRef.current = ayahs;
  unitLastRef.current = unitLast;
  leftRef.current = left;
  repeatRef.current = repeat;
  pageLeftRef.current = pageLeft;
  pageRepeatRef.current = pageRepeat;
  pageRef.current = page;

  function advanceAfterAyah() {
    if (leftRef.current > 1) {
      setLeft((n) => n - 1);
      setReplay((n) => n + 1);
      return;
    }
    const list = ayahsRef.current;
    const cur = list[idxRef.current];
    const next = list.findIndex((a, i) => (
      i > idxRef.current && !(cur && a.surah === cur.surah && a.ayah <= unitLastRef.current)
    ));
    if (next >= 0) {
      setIdx(next);
      setLeft(repeatRef.current);
      return;
    }
    if (pageLeftRef.current > 1) {
      setPageLeft((n) => n - 1);
      setIdx(0);
      setLeft(repeatRef.current);
      setReplay((n) => n + 1);
      return;
    }
    if (pageRef.current < MUSHAF_PAGES) {
      setPage((p) => p + 1);
      setLeft(repeatRef.current);
      return;
    }
    setPlaying(false);
  }

  const { audioRef, onTime, onEnded, onError } = useAyahAudio({
    playing,
    ayah: current?.ayah || 0,
    clipSrc,
    surahSrc,
    tRow,
    ayahs,
    setAyah: () => {},
    setPlaying,
    enabled: canPlay,
    replayKey: replay,
    onFinishAyah: advanceAfterAyah,
    unitLast,
  });

  useEffect(() => {
    const list = recitersOf(riwayah);
    if (!list.some((r) => r.id === reciterId) && list[0]) setReciterId(list[0].id);
  }, [riwayah, reciterId]);

  useEffect(() => {
    if (!qira.surahs || !current) return;
    if (hasSurah(qira, current.surah)) return;
    setPlaying(false);
    surahStartPage(qira.surahs[0]).then((p) => setPage(p));
  }, [riwayah, current?.surah, qira]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr("");
    loadPageAyahs(page)
      .then((rows) => {
        if (!alive) return;
        setAyahs(rows);
        setIdx(0);
        setLeft(repeat);
        setPageLeft(pageRepeat);
        setSrcI(0);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setAyahs([]);
        setErr(en ? "Could not load this page." : "تعذّر تحميل آيات هذه الصفحة.");
        setLoading(false);
      });
    return () => { alive = false; };
  }, [page, en]);

  useEffect(() => {
    setSyncBy({});
    if (!ayahs.length) return undefined;
    let alive = true;
    const moshafId = reciter?.moshafId || HAFS_PAGE_MOSHAF;
    const ids = [...new Set(ayahs.map((a) => a.surah))];
    Promise.all(ids.map((s) => loadRecitationSync(moshafId, s))).then((all) => {
      if (!alive) return;
      setSyncBy(Object.fromEntries(ids.map((s, i) => [s, all[i]])));
    });
    return () => { alive = false; };
  }, [ayahs, reciter?.moshafId]);

  function jumpPage(delta) {
    setPage((p) => Math.min(MUSHAF_PAGES, Math.max(1, p + delta)));
    setPlaying(false);
  }

  async function onSurah(e) {
    const s = Number(e.target.value);
    if (!s) return;
    setPlaying(false);
    if (!hasSurah(qira, s)) return;
    const p = await surahStartPage(s);
    setPage(p);
  }

  function onRiwayah(e) {
    setPlaying(false);
    setRiwayah(e.target.value);
  }

  const surahNow = current?.surah || 1;
  const pageSrcs = mushafPageSrcs(page);
  const pageSrc = pageSrcs[Math.min(srcI, pageSrcs.length - 1)];

  function pickAyah(i) {
    setIdx(i);
    setLeft(repeat);
    setPlaying(true);
  }

  return (
    <section id="mushaf" className="section mushaf">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("mushaf", "eyebrow", en, home) || (en ? "Memorization mushaf" : "القرآن المحفظ")}</span>
          <h2 className="section__title">{homeText("mushaf", "title", en, home) || (en ? "Listen and follow the Mushaf" : "المصحف المحفظ")}</h2>
          <p className="section__lead">
            {homeText("mushaf", "lead", en, home)
              || (en
                ? "Follow the page and listen ayah by ayah in the ten qira'at, with reciter choice and ayah repeat."
                : "تابع صفحة المصحف واستمع آيةً آيةً بالحفظ والمراجعة، بالقراءات العشر.")}
          </p>
        </Reveal>

        <div className="mushaf__grid">
          <div className="mushaf__page">
            <div className="mushaf-hl-wrap">
              <img
                src={pageSrc}
                alt={en ? `Mushaf page ${page}` : `صفحة المصحف ${page}`}
                onError={() => setSrcI((i) => (i + 1 < pageSrcs.length ? i + 1 : i))}
              />
              {current && (
                <AyahHighlightOverlay
                  shapes={sync?.shapes}
                  units={units}
                  ayah={markAyah}
                  page={page}
                  onPick={(n) => {
                    const i = ayahs.findIndex((a) => a.surah === current.surah && a.ayah === n);
                    if (i >= 0) pickAyah(i);
                  }}
                />
              )}
            </div>
          </div>

          <div className="mushaf__panel">
            <label className="mushaf__label">{en ? "Narration" : "الرواية"}</label>
            <select className="mushaf__select" value={riwayah} onChange={onRiwayah}>
              {QIRAAT.map((r) => <option key={r.id} value={r.id}>{r.ar}</option>)}
            </select>

            <label className="mushaf__label">{en ? "Reciter" : "القارئ"}</label>
            <select className="mushaf__select" value={reciter.id} onChange={(e) => { setReciterId(e.target.value); setPlaying(false); }}>
              {reciters.map((r) => <option key={r.id} value={r.id}>{r.ar}</option>)}
            </select>

            <label className="mushaf__label">{en ? "Surah" : "السورة"}</label>
            <select className="mushaf__select" value={surahNow} onChange={onSurah}>
              {SURAH_AR.map((name, i) => (
                <option key={name} value={i + 1} disabled={!hasSurah(qira, i + 1)}>{i + 1} — {name}</option>
              ))}
            </select>

            <label className="mushaf__label">{en ? "Page" : "الصفحة"}</label>
            <div className="mushaf__pager">
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => jumpPage(1)} disabled={page >= MUSHAF_PAGES}>{en ? "Next" : "التالي"}</button>
              <input
                className="mushaf__page-input"
                type="number"
                min="1"
                max={MUSHAF_PAGES}
                value={page}
                onChange={(e) => setPage(Math.min(MUSHAF_PAGES, Math.max(1, Number(e.target.value) || 1)))}
              />
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => jumpPage(-1)} disabled={page <= 1}>{en ? "Prev" : "السابق"}</button>
            </div>

            <label className="mushaf__label">{en ? "Repeat each ayah" : "تكرار كل آية"}</label>
            <select className="mushaf__select" value={repeat} onChange={(e) => { const n = Number(e.target.value) || 1; setRepeat(n); setLeft(n); }}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <label className="mushaf__label">{en ? "Repeat the page" : "تكرار الصفحة كاملة"}</label>
            <select className="mushaf__select" value={pageRepeat} onChange={(e) => { const n = Number(e.target.value) || 1; setPageRepeat(n); setPageLeft(n); }}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <div className="mushaf__now">
              {loading ? (en ? "Loading…" : "جارٍ التحميل…") : err ? err : current ? (
                <>
                  <strong>{SURAH_AR[current.surah - 1]}</strong>
                  <span>{en ? `Ayah ${current.ayah}` : `الآية ${current.ayah}`}</span>
                  {!surahAllowed && (
                    <p className="mushaf__ayah">
                      {en ? "This surah is not published in the selected riwayah." : "هذه السورة غير متوفّرة في الرواية المختارة."}
                    </p>
                  )}
                  {current.text ? <p className="mushaf__ayah">{current.text}</p> : null}
                  {wholeSurah && (
                    <p className="mushaf__ayah">
                      {en
                        ? "No ayah timing is published for this riwayah: the whole surah plays without ayah-by-ayah highlighting."
                        : "لا يتوفّر توقيت آيات منشور لهذه الرواية: تُتلى السورة كاملة دون تظليل آيةً آية."}
                    </p>
                  )}
                </>
              ) : null}
            </div>

            {!loading && ayahs.length > 0 && (
              <div className="mushaf__ayahs" role="listbox" aria-label={en ? "Ayahs on this page" : "آيات الصفحة"}>
                {ayahs.map((a, i) => (
                  <button
                    key={`${a.surah}-${a.ayah}`}
                    type="button"
                    className={
                      current && a.surah === current.surah && ayahMark(a.ayah, markAyah, units) === "is-on"
                        ? "active"
                        : i < idx ? "done" : ""
                    }
                    onClick={() => pickAyah(i)}
                  >
                    {a.ayah}
                  </button>
                ))}
              </div>
            )}

            <div className="mushaf__playrow">
              <button
                type="button"
                className="btn btn--gold mushaf__play"
                onClick={() => setPlaying((v) => !v)}
                disabled={!canPlay}
              >
                {playing ? (en ? "Pause" : "إيقاف") : (en ? "Play" : "تشغيل")}
              </button>
              <audio ref={audioRef} preload="none" onTimeUpdate={onTime} onEnded={onEnded} onError={onError} />
            </div>
            <p className="muted mushaf__note">
              {en
                ? "Madinah Mushaf pages with ayah-by-ayah recitation of the ten qira'at (MP3 Quran / everyayah) for memorization and review."
                : "صفحات مصحف المدينة مع تلاوة القراءات العشر آيةً آيةً للحفظ والمراجعة."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
