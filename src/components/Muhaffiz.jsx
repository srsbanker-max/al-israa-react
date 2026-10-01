import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { RECITERS, playAyahClip } from "../lib/mushafPlayer.js";
import { AYAH_COUNTS, SURAH_AR, consumeSpoken, loadSurahAyahs, speechSupported, createSpeech } from "../lib/muhaffiz.js";
import { sessionScore } from "../lib/muhaffizScores.js";
import Store from "../lib/store.js";
import { persistLocal, apiAdd } from "../lib/persist.js";
import { beginPageLoad, endPageLoad } from "../lib/pageLoader.js";

export const MUHAFFIZ_VERSION = "1.0.1";

export default function Muhaffiz() {
  const { lang, me } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const audioRef = useRef(null);
  const recRef = useRef(null);
  const wantListen = useRef(false);
  const cursorRef = useRef(0);
  const ayahsRef = useRef([]);
  const idxRef = useRef(0);
  const processedRef = useRef(0);
  const autoRef = useRef(false);
  const failRef = useRef(0);
  const promptAfterRef = useRef(3);
  const strictRef = useRef("medium");

  const [mode, setMode] = useState("home");
  const [surah, setSurah] = useState(1);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [reciterId, setReciterId] = useState("ayyoub");
  const [promptAfter, setPromptAfter] = useState(3);
  const [method, setMethod] = useState("hidden");
  const [strictness, setStrictness] = useState("medium");
  const [ayahs, setAyahs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [listening, setListening] = useState(false);
  const [autoPrompt, setAutoPrompt] = useState(false);
  const [hint, setHint] = useState("");
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [speechOk] = useState(() => speechSupported());
  const [saveNote, setSaveNote] = useState("");
  const savedRef = useRef(false);
  const statsRef = useRef({ correct: 0, mistakes: 0, attempts: 0 });

  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const last = AYAH_COUNTS[surah - 1] || 1;
  const current = ayahs[idx] || null;
  const words = current?.words || [];

  useEffect(() => { ayahsRef.current = ayahs; }, [ayahs]);
  useEffect(() => { idxRef.current = idx; cursorRef.current = cursor; }, [idx, cursor]);
  useEffect(() => { autoRef.current = autoPrompt; }, [autoPrompt]);
  useEffect(() => { promptAfterRef.current = promptAfter; }, [promptAfter]);
  useEffect(() => { strictRef.current = strictness; }, [strictness]);
  useEffect(() => { statsRef.current = { correct, mistakes, attempts }; }, [correct, mistakes, attempts]);

  useEffect(() => {
    setToAyah((t) => Math.min(last, Math.max(1, t)));
    setFromAyah((f) => Math.min(last, Math.max(1, f)));
  }, [surah, last]);

  useEffect(() => () => stopListen(true), []);

  function stopAudio() {
    const el = audioRef.current;
    if (el) { el.pause(); el.removeAttribute("src"); el.load(); }
  }

  function stopListen(hard) {
    wantListen.current = false;
    setListening(false);
    const rec = recRef.current;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try { rec.abort(); } catch {}
      recRef.current = null;
    }
    if (hard) stopAudio();
  }

  function applySpoken(text, asAttempt) {
    const row = ayahsRef.current[idxRef.current];
    if (!row) return;
    const from = cursorRef.current;
    const out = consumeSpoken(text, row.words, from, strictRef.current);
    if (out.gained) {
      setCursor(out.cursor);
      cursorRef.current = out.cursor;
      setCorrect((n) => {
        const v = n + out.gained;
        statsRef.current.correct = v;
        return v;
      });
      setHint("");
      setHeard("");
      failRef.current = 0;
      if (out.cursor >= row.words.length) {
        window.setTimeout(() => advanceAyah(), 280);
      }
    }
    if (out.mistakes) {
      setMistakes((n) => {
        const v = n + out.mistakes;
        statsRef.current.mistakes = v;
        return v;
      });
      setHint(row.words[cursorRef.current] || "");
      if (asAttempt) {
        setAttempts((n) => {
          const v = n + 1;
          statsRef.current.attempts = v;
          return v;
        });
        failRef.current += 1;
        if (failRef.current >= promptAfterRef.current) {
          failRef.current = 0;
          promptThenSkip(row);
        }
      }
    }
  }

  function promptThenSkip(row) {
    const el = audioRef.current;
    const after = () => {
      const item = ayahsRef.current[idxRef.current];
      if (!item) return;
      const next = cursorRef.current + 1;
      if (next >= item.words.length) {
        advanceAyah();
        return;
      }
      setCursor(next);
      cursorRef.current = next;
      setHint("");
      startListen();
    };
    wantListen.current = false;
    setListening(false);
    const rec = recRef.current;
    if (rec) try { rec.abort(); } catch {}
    if (!el || !row) { after(); return; }
    el.onended = after;
    playAyahClip(el, reciter.folder, row.surah, row.ayah).catch(after);
  }

  function advanceAyah() {
    const list = ayahsRef.current;
    const next = idxRef.current + 1;
    if (next >= list.length) {
      goToReport();
      return;
    }
    setIdx(next);
    idxRef.current = next;
    setCursor(0);
    cursorRef.current = 0;
    setHint("");
    setHeard("");
    if (autoRef.current) playAyah(list[next], true);
  }

  function onSpeechResult(ev) {
    let interim = "";
    for (let i = processedRef.current; i < ev.results.length; i++) {
      const res = ev.results[i];
      const alt = [res[0]?.transcript, res[1]?.transcript, res[2]?.transcript].filter(Boolean).join(" ");
      if (res.isFinal) {
        processedRef.current = i + 1;
        applySpoken(alt, true);
      } else {
        interim += " " + (res[0]?.transcript || "");
      }
    }
    const t = interim.trim();
    setHeard(t);
  }

  function startListen() {
    stopAudio();
    if (!speechOk) {
      setErr(en ? "Voice input needs Chrome or Edge on HTTPS. You can type the words instead." : "التسميع الصوتي يعمل على كروم أو إيدج عبر HTTPS. يمكنك كتابة الكلمات بدلاً منه.");
      return;
    }
    stopListen(false);
    const rec = createSpeech();
    if (!rec) return;
    recRef.current = rec;
    processedRef.current = 0;
    wantListen.current = true;
    rec.onresult = onSpeechResult;
    rec.onerror = () => { if (wantListen.current) setListening(false); };
    rec.onend = () => {
      if (!wantListen.current) return;
      processedRef.current = 0;
      try { rec.start(); setListening(true); } catch { setListening(false); }
    };
    try {
      rec.start();
      setListening(true);
      setErr("");
    } catch {
      setListening(false);
    }
  }

  function playAyah(row, thenListen) {
    const el = audioRef.current;
    const item = row || current;
    if (!el || !item) return;
    wantListen.current = false;
    setListening(false);
    const rec = recRef.current;
    if (rec) try { rec.abort(); } catch {}
    el.onended = () => {
      if (thenListen || autoRef.current) startListen();
    };
    playAyahClip(el, reciter.folder, item.surah, item.ayah).catch(() => {
      if (thenListen) startListen();
    });
  }

  async function startSession() {
    const a = Math.min(fromAyah, toAyah);
    const b = Math.max(fromAyah, toAyah);
    setLoading(true);
    setErr("");
    beginPageLoad(8000);
    try {
      const all = await loadSurahAyahs(surah);
      const slice = all.filter((x) => x.ayah >= a && x.ayah <= b);
      if (!slice.length) throw new Error("empty");
      setAyahs(slice);
      ayahsRef.current = slice;
      setIdx(0);
      idxRef.current = 0;
      setCursor(0);
      cursorRef.current = 0;
      setCorrect(0);
      setMistakes(0);
      setAttempts(0);
      setHint("");
      setHeard("");
      setSaveNote("");
      savedRef.current = false;
      statsRef.current = { correct: 0, mistakes: 0, attempts: 0 };
      failRef.current = 0;
      setMode("session");
      setLoading(false);
      if (autoPrompt) window.setTimeout(() => playAyah(slice[0], true), 200);
    } catch {
      setErr(en ? "Could not load this surah." : "تعذّر تحميل السورة.");
      setLoading(false);
    } finally {
      endPageLoad();
    }
  }

  function submitTyped(e) {
    e?.preventDefault();
    const t = typed.trim();
    if (!t) return;
    setAttempts((n) => n + 1);
    applySpoken(t, true);
    setTyped("");
  }

  function goBackAyah() {
    if (idx <= 0) {
      setCursor(0);
      cursorRef.current = 0;
      failRef.current = 0;
      return;
    }
    const n = idx - 1;
    setIdx(n);
    idxRef.current = n;
    setCursor(0);
    cursorRef.current = 0;
    setHint("");
    failRef.current = 0;
  }

  function persistSession() {
    if (savedRef.current) return;
    const stats = statsRef.current;
    const score = sessionScore(stats.correct, stats.mistakes);
    if (score == null) {
      setSaveNote(en
        ? "No words were recited, so no mark was saved."
        : "لم تُحفظ علامة لأن الجلسة لم تتضمن كلمات مقروءة.");
      return;
    }
    savedRef.current = true;
    if (!me || me.role !== "student" || !me.id) {
      setSaveNote(en
        ? "Sign in as a student to save this mark in your grades file."
        : "سجّل الدخول كطالب لحفظ هذه العلامة في خانة تقييم الحفظ الذاتي لدى معلّمك.");
      return;
    }
    const a = Math.min(fromAyah, toAyah);
    const b = Math.max(fromAyah, toAyah);
    const list = ayahsRef.current || [];
    const done = Math.min(list.length || 0, idxRef.current + 1);
    const entry = {
      studentId: me.id,
      studentName: me.name || "",
      studentEmail: me.email || "",
      date: new Date().toISOString(),
      surah,
      surahName: SURAH_AR[surah - 1] || "",
      fromAyah: a,
      toAyah: b,
      correct: stats.correct,
      mistakes: stats.mistakes,
      attempts: stats.attempts,
      ayahsDone: done,
      ayahsTotal: list.length,
      score,
      reciter: reciterId,
      method,
      strictness,
    };
    persistLocal(
      () => Store.addMuhaffizScore(entry),
      () => apiAdd("muhaffizScores", entry)
    );
    setSaveNote(en
      ? `Saved: ${score}/100. Your teacher, supervisor, and deputy can see the self-memorization average.`
      : `حُفظت علامتك: ${score} من 100. تظهر في خانة تقييم الحفظ الذاتي لدى معلّمك والمشرف العام ونائبه.`);
  }

  function goToReport() {
    stopListen(true);
    persistSession();
    setMode("report");
  }

  function finish() {
    goToReport();
  }

  const totalAyahs = ayahs.length || 1;
  const ayahLabel = current ? `${idx + 1}/${totalAyahs}` : "—";
  const reportScore = sessionScore(correct, mistakes);
  const isStudent = !!(me && me.role === "student" && me.id);

  return (
    <section id="muhaffiz" className="section muh">
      <div className="container">
        {mode !== "session" && (
          <Reveal className="section__head">
            <span className="eyebrow">{homeText("muhaffiz", "eyebrow", en, home) || (en ? "Self muhaffiz" : "المحفّظ الآلي")}</span>
            <h2 className="section__title">{homeText("muhaffiz", "title", en, home) || (en ? "Test your memorization" : "اختبر حفظك مع المحفّظ الذاتي")}</h2>
            <p className="section__lead">{homeText("muhaffiz", "lead", en, home) || (en ? "Recite aloud. The tester follows each word, plays a model recitation, and shows mistakes instantly — using the Uthmani Mushaf text and ayah-by-ayah audio." : "اقرأ بصوتك، فيتابع المحفّظ الكلمات، ويسمّعك التلاوة المعتمدة، وينبّه عند الخطأ — بنص المصحف العثماني وتلاوة آيةً آية.")}</p>
          </Reveal>
        )}

        {mode === "home" && (
          <>
            <div className="muh__banner">
              <span className="muh__badge">{isStudent ? (en ? "Signed in" : "مسجّل") : (en ? "Guest recitation" : "تسميع ذاتي")}</span>
              <div>
                <h3>{en ? "Start a recitation session" : "ابدأ جلسة التسميع"}</h3>
                <p>{en ? "Choose the surah and ayah range, then recite clearly. The tester follows each word and alerts on a mistake." : "اختر السورة ونطاق الآيات، ثم اقرأ بصوت واضح. سيقوم المحفّظ الذاتي بمتابعة الكلمات والتنبيه عند الخطأ."}</p>
                <p className="muh__guest">{isStudent
                  ? (en ? "Each finished session is saved as a mark in your self-memorization average — separate from the overall GPA." : "كل جلسة تُنهيها تُحفظ كعلامة في معدّل الحفظ الذاتي — منفصلة عن المعدّل العام — وتظهر لمعلّمك والمشرف.")
                  : (en ? "You can try without an account. Saving results needs registration." : "يمكنك التجربة بدون تسجيل، لكن حفظ النتائج في لوحة التقدم يتطلب إنشاء حساب.")}</p>
              </div>
            </div>
            <form id="muh-setup" className="muh__settings" onSubmit={(e) => { e.preventDefault(); startSession(); }}>
              <div className="muh__settings-head">
                <h3>{en ? "Recitation settings" : "إعدادات التسميع"}</h3>
                <p>{en ? "Choose a range that suits you" : "اختر النطاق المناسب لك"}</p>
              </div>
              <label className="muh__row">
                <span>{en ? "Surah" : "السورة الكريمة"}</span>
                <select value={surah} onChange={(e) => { const n = Number(e.target.value); setSurah(n); setFromAyah(1); setToAyah(AYAH_COUNTS[n - 1] || 1); }}>
                  {SURAH_AR.map((name, i) => <option key={name} value={i + 1}>{i + 1}. سورة {name}</option>)}
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "Recitation mode" : "طريقة التسميع"}</span>
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="hidden">{en ? "Test — text hidden" : "اختبار – النص مخفي"}</option>
                  <option value="shown">{en ? "Review — text visible" : "مراجعة – النص ظاهر"}</option>
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "From ayah" : "من الآية"}</span>
                <select value={fromAyah} onChange={(e) => setFromAyah(Number(e.target.value))}>
                  {Array.from({ length: last }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{en ? `Ayah ${n}` : `آية ${n}`}</option>)}
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "To ayah" : "إلى الآية"}</span>
                <select value={toAyah} onChange={(e) => setToAyah(Number(e.target.value))}>
                  {Array.from({ length: last }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{en ? `Ayah ${n}` : `آية ${n}`}</option>)}
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "Checking level" : "مستوى التدقيق في التسميع"}</span>
                <select value={strictness} onChange={(e) => setStrictness(e.target.value)}>
                  <option value="easy">{en ? "Easy — skip minor slips" : "بسيط – يتجاوز الأخطاء اليسيرة"}</option>
                  <option value="medium">{en ? "Medium — balanced check" : "متوسط – تدقيق متوازن"}</option>
                  <option value="hard">{en ? "Strict — tight check" : "قوي – تدقيق شديد"}</option>
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "Attempts before prompt" : "المحاولات قبل التلقين"}</span>
                <select value={promptAfter} onChange={(e) => setPromptAfter(Number(e.target.value) || 3)}>
                  <option value={1}>{en ? "1 attempt then the reciter prompts" : "محاولة واحدة ثم يلقّن القارئ"}</option>
                  <option value={3}>{en ? "3 attempts then the reciter prompts" : "3 محاولات ثم يلقّن القارئ"}</option>
                  <option value={5}>{en ? "5 attempts then the reciter prompts" : "5 محاولات ثم يلقّن القارئ"}</option>
                </select>
              </label>
              <label className="muh__row">
                <span>{en ? "Reciter for correction and prompting" : "القارئ عند التصحيح والتلقين"}</span>
                <select value={reciterId} onChange={(e) => setReciterId(e.target.value)}>
                  {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.ar}</option>)}
                </select>
              </label>
              <p className="muh__setup-note">
                {en
                  ? "After a repeated mistake the reciter plays the ayah, then you continue from the next word."
                  : "عند تكرار الخطأ، يلقّنك القارئ الآية ثم تكمل من الكلمة التالية."}
              </p>
              <button type="submit" className="muh__start" disabled={loading}>
                {loading ? (en ? "Loading…" : "جارٍ التحميل…") : (en ? "Start recitation session" : "ابدأ جلسة التسميع")}
              </button>
              {err ? <p className="muh__err">{err}</p> : null}
            </form>
            <p className="muh__ver">{en ? "Self muhaffiz" : "المحفّظ الذاتي"} <span>Version {MUHAFFIZ_VERSION}</span></p>
          </>
        )}

        {mode === "session" && current && (
          <div className="muh__session">
            <div className="muh__banner">
              <span className="muh__badge">{en ? "Guest recitation" : "تسميع ذاتي"}</span>
              <div>
                <h3>{en ? "Recitation session" : "ابدأ جلسة التسميع"}</h3>
                <p>{en ? "Choose the range, then recite clearly. The tester follows the words and alerts on a mistake." : "اختر السورة ونطاق الآيات، ثم اقرأ بصوت واضح. سيقوم المحفّظ الذاتي بمتابعة الكلمات والتنبيه عند الخطأ."}</p>
              </div>
            </div>
            <div className="muh__stats">
              <div><strong>{correct}</strong><span>{en ? "Correct words" : "كلمات صحيحة"}</span></div>
              <div><strong>{mistakes}</strong><span>{en ? "Mistakes" : "الأخطاء"}</span></div>
              <div><strong>{ayahLabel}</strong><span>{en ? "Ayah" : "الآية"}</span></div>
              <div><strong>{attempts}</strong><span>{en ? "Attempts" : "المحاولات"}</span></div>
            </div>
            <div className="muh__surah" aria-hidden="true">سُورَةُ {SURAH_AR[current.surah - 1]}</div>
            <div className="muh__words" dir="rtl">
              {words.map((w, i) => (
                <span key={`${current.ayah}-${i}`} className={"muh__word" + (i < cursor ? " is-done" : i === cursor ? " is-now" : "") + (method === "shown" ? " is-shown" : "")}>
                  {i < cursor || method === "shown" ? w : ""}
                  {i === 0 || i === words.length - 1 ? <em>{i + 1}</em> : null}
                </span>
              ))}
            </div>
            <p className="muh__said-lbl">{en ? "What was said" : "ما قيل"}</p>
            <div className="muh__heard">{hint ? (en ? `Correct word: ${hint}` : `الكلمة الصحيحة: ${hint}`) : (heard || typed || "—")}</div>
            <p className={"muh__live" + (listening ? " is-on" : "")}>
              <i />
              {listening
                ? (en ? "Listening now… recite clearly" : "يستمع الآن… اقرأ بوضوح")
                : (en ? "Microphone paused" : "الميكروفون متوقف")}
            </p>
            <form className="muh__type" onSubmit={submitTyped}>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={en ? "Or type the next word" : "أو اكتب الكلمة التالية"}
                dir="rtl"
              />
              <button type="submit" className="btn btn--gold-outline btn--sm">{en ? "Submit" : "إدخال"}</button>
            </form>
            <div className="muh__actions">
              <button type="button" className="muh__act muh__act--listen" onClick={() => playAyah(current, false)}>
                <span>🎧</span>{en ? `Listen to ayah ${current.ayah}` : `استماع للآية ${current.ayah}`}
              </button>
              <button type="button" className={"muh__act" + (autoPrompt ? " is-on" : "")} onClick={() => { const v = !autoPrompt; setAutoPrompt(v); if (v) playAyah(current, true); }}>
                <span>🔊</span>{en ? "Auto prompt" : "التلقين التلقائي"}
              </button>
              <button type="button" className="muh__act" onClick={() => listening ? stopListen(true) : startListen()}>
                <span>{listening ? "⏸" : "🎤"}</span>{listening ? (en ? "Pause" : "إيقاف مؤقت") : (en ? "Start mic" : "تشغيل الميكروفون")}
              </button>
              <button type="button" className="muh__act" onClick={goBackAyah}>
                <span>↩</span>{en ? "Back" : "رجوع"}
              </button>
              <button type="button" className="muh__act muh__act--end" onClick={finish}>
                <span>📄</span>{en ? "End & report" : "إنهاء وعرض التقرير"}
              </button>
            </div>
            {err ? <p className="muh__err">{err}</p> : null}
            <p className="muh__ver">{en ? "Self muhaffiz" : "المحفّظ الذاتي"} <span>Version {MUHAFFIZ_VERSION}</span></p>
            <audio ref={audioRef} preload="none" />
          </div>
        )}

        {mode === "report" && (
          <div className="muh__report">
            <h3>{en ? "Session report" : "تقرير الجلسة"}</h3>
            <div className="muh__stats">
              <div><strong>{correct}</strong><span>{en ? "Correct words" : "كلمات صحيحة"}</span></div>
              <div><strong>{mistakes}</strong><span>{en ? "Mistakes" : "الأخطاء"}</span></div>
              <div><strong>{ayahs.length ? `${Math.min(idx + 1, ayahs.length)}/${ayahs.length}` : "—"}</strong><span>{en ? "Ayahs" : "الآيات"}</span></div>
              <div><strong>{attempts}</strong><span>{en ? "Attempts" : "المحاولات"}</span></div>
            </div>
            {reportScore != null && (
              <div className="muh__grade">
                <strong>{reportScore}</strong>
                <span>{en ? "Session mark /100" : "علامة الجلسة /100"}</span>
              </div>
            )}
            {saveNote ? <p className={"muh__saved" + (isStudent && savedRef.current ? "" : " is-guest")}>{saveNote}</p> : null}
            <div className="muh__cta">
              <button type="button" className="btn btn--gold" onClick={() => { setMode("home"); setAyahs([]); setSaveNote(""); }}>{en ? "New session" : "جلسة جديدة"}</button>
            </div>
            <p className="muh__ver">{en ? "Self muhaffiz" : "المحفّظ الذاتي"} <span>Version {MUHAFFIZ_VERSION}</span></p>
          </div>
        )}
      </div>
    </section>
  );
}
