import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { ayahAudioSrc } from "../lib/mushafPlayer.js";

const RECITE_FALLBACK = ayahAudioSrc("Alafasy_128kbps", 7, 204);

export default function Intro({ onFinish }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const i = home.intro || {};
  const prefersReduced = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [phase, setPhase] = useState("gate"); // gate | playing | done
  const [removed, setRemoved] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSound, setShowSound] = useState(false);

  const canvasRef = useRef(null);
  const aRecite = useRef(null);
  const aVoice = useRef(null);
  const aAmb = useRef(null);

  const rafId = useRef(null);
  const particles = useRef([]);
  const introTimer = useRef(null);
  const finished = useRef(false);
  const mutedRef = useRef(false);
  const audioUnlocked = useRef(false);
  const reciteFellBack = useRef(false);
  const nameSpoken = useRef(false);

  useEffect(() => { mutedRef.current = muted; }, [muted]);

  useEffect(() => {
    document.body.classList.add("intro-active");
    let resizeT;
    const onResize = () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { if (rafId.current) { sizeCanvas(); makeParticles(); } }, 200);
    };
    window.addEventListener("resize", onResize);
    if (prefersReduced) {
      // still show gate so audio can be unlocked by a gesture
    }
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(rafId.current);
      clearTimeout(introTimer.current);
      document.body.classList.remove("intro-active");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- particles ---------- */
  function sizeCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = canvas.getContext("2d");
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn() {
    return {
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 2.2 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(Math.random() * 0.5 + 0.1),
      a: Math.random() * 0.6 + 0.1,
      tw: Math.random() * 0.02 + 0.005,
      tdir: Math.random() < 0.5 ? 1 : -1,
    };
  }
  function makeParticles() {
    const count = Math.min(120, Math.round((innerWidth * innerHeight) / 14000));
    particles.current = Array.from({ length: count }, spawn);
  }
  function drawParticles() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of particles.current) {
      p.x += p.vx; p.y += p.vy; p.a += p.tw * p.tdir;
      if (p.a <= 0.08 || p.a >= 0.75) p.tdir *= -1;
      if (p.y < -10) { p.y = innerHeight + 10; p.x = Math.random() * innerWidth; }
      if (p.x < -10) p.x = innerWidth + 10;
      if (p.x > innerWidth + 10) p.x = -10;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(243,228,176,${p.a})`);
      g.addColorStop(1, "rgba(243,228,176,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId.current = requestAnimationFrame(drawParticles);
  }
  function startParticles() {
    if (prefersReduced) return;
    sizeCanvas();
    makeParticles();
    cancelAnimationFrame(rafId.current);
    drawParticles();
  }
  function stopParticles() { cancelAnimationFrame(rafId.current); }

  /* ---------- audio ---------- */
  function safePlay(el, vol = 1) {
    if (!el) return Promise.resolve();
    el.volume = mutedRef.current ? 0 : vol;
    const p = el.play();
    return p && p.catch ? p.catch(() => {}) : Promise.resolve();
  }
  function fade(el, to, ms) {
    if (!el) return;
    const from = el.volume;
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - start) / ms);
      el.volume = mutedRef.current ? 0 : from + (to - from) * t;
      if (t < 1) requestAnimationFrame(step);
      else if (to === 0) el.pause();
    })(start);
  }
  function speakName() {
    if (nameSpoken.current || mutedRef.current) return;
    if (!("speechSynthesis" in window)) return;
    nameSpoken.current = true;
    try {
      const say = () => {
        const u = new SpeechSynthesisUtterance("مَقْرَأَةُ الإِسْرَاءِ العَالَمِيَّة");
        u.lang = "ar-SA"; u.rate = 0.88; u.pitch = 0.9;
        const voices = speechSynthesis.getVoices();
        const ar = voices.find((v) => /^ar/i.test(v.lang));
        if (ar) u.voice = ar;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      };
      if (speechSynthesis.getVoices().length) say();
      else { speechSynthesis.onvoiceschanged = say; setTimeout(say, 300); }
    } catch (e) { /* ignore */ }
  }
  function playName() {
    let usedTts = false;
    const v = aVoice.current;
    v.addEventListener("error", () => { if (!usedTts) { usedTts = true; speakName(); } }, { once: true });
    const p = v.play();
    if (p && p.catch) {
      p.then(() => { v.volume = mutedRef.current ? 0 : 1; })
        .catch(() => { if (!usedTts) { usedTts = true; speakName(); } });
    }
  }
  function startAudioSequence() {
    if (audioUnlocked.current) return;
    audioUnlocked.current = true;
    safePlay(aAmb.current, 0.0);
    fade(aAmb.current, 0.25, 2500);
    const rec = aRecite.current;
    rec.addEventListener("ended", playName, { once: true });
    const useFallback = () => {
      if (reciteFellBack.current) return;
      reciteFellBack.current = true;
      rec.src = RECITE_FALLBACK;
      rec.load();
      safePlay(rec, 0.95).then(() => {
        if (rec.networkState === 3 || rec.error) setTimeout(playName, 500);
      });
    };
    const unavailable = () => rec.error || rec.networkState === 3;
    rec.addEventListener("error", useFallback, { once: true });
    if (unavailable()) useFallback();
    else safePlay(rec, 0.95).then(() => { if (unavailable()) useFallback(); });
  }

  /* ---------- timeline ---------- */
  function beginIntro() {
    setPhase("playing");
    setShowSound(false);
    startParticles();
    startAudioSequence();
    const total = prefersReduced ? 1200 : 11500;
    introTimer.current = setTimeout(endIntro, total);
  }
  function endIntro() {
    if (finished.current) return;
    finished.current = true;
    clearTimeout(introTimer.current);
    fade(aAmb.current, 0, 1800);
    setPhase("done");
    document.body.classList.remove("intro-active");
    setShowSound(true);
    setTimeout(() => { stopParticles(); setRemoved(true); }, 1600);
    if (window.location.hash === "#register") {
      setTimeout(() => {
        document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
    }
    if (onFinish) onFinish();
  }
  function skipIntro() {
    fade(aRecite.current, 0, 600);
    setTimeout(() => safePlay(aVoice.current, 1), 200);
    fade(aVoice.current, 0, 1400);
    endIntro();
  }
  function toggleMute() {
    setMuted((m) => {
      const next = !m;
      mutedRef.current = next;
      [aRecite.current, aVoice.current, aAmb.current].forEach((el) => { if (el) el.muted = next; });
      if (next && "speechSynthesis" in window) speechSynthesis.cancel();
      return next;
    });
  }

  return (
    <>
      {!removed && (
        <div
          id="intro"
          className={"intro" + (phase === "playing" ? " is-playing" : "") + (phase === "done" ? " is-done" : "")}
          aria-hidden={phase === "done"}
        >
          <canvas ref={canvasRef} className="intro__particles" />
          <div className="intro__lightbeam" aria-hidden="true" />
          <div className="intro__vignette" aria-hidden="true" />

          <div className="intro__stage">
            <div className="intro__halo" aria-hidden="true" />
            <div className="intro__logo-wrap">
              <img src="/assets/logo.png" alt="شعار أكاديمية و مقرأة الإسراء العالمية" className="intro__logo" />
              <div className="intro__logo-glow" aria-hidden="true" />
              <div className="intro__page-rays" aria-hidden="true" />
            </div>
            <p className="intro__tagline">{homeText("intro", "tagline", en, home) || i.taglineAr}</p>
          </div>

          <div className={"enter-gate" + (phase !== "gate" ? " is-hidden" : "")}>
            <div className="enter-gate__inner">
              <div className="enter-gate__ring" aria-hidden="true" />
              <img src="/assets/logo.png" alt="" className="enter-gate__logo" aria-hidden="true" />
              <h1 className="enter-gate__title">{en ? (i.titleEn || i.titleAr) : i.titleAr}</h1>
              <p className="enter-gate__sub">
                {en
                  ? (i.subEn || i.taglineEn || i.titleEn || "")
                  : (i.taglineAr && i.taglineAr !== i.titleAr ? i.taglineAr : "")}
              </p>
              <button className="enter-gate__btn" type="button" onClick={beginIntro}>
                <span className="enter-gate__btn-text">{homeText("intro", "btn", en, home) || i.btnAr}</span>
                <span className="enter-gate__btn-note">{homeText("intro", "btnNote", en, home) || i.btnNoteAr}</span>
              </button>
            </div>
          </div>

          {phase === "playing" && (
            <button className="intro__skip" type="button" onClick={skipIntro}>{homeText("intro", "skip", en, home) || i.skipAr}</button>
          )}

          <audio ref={aRecite} preload="auto" src="/assets/audio/recitation.mp3" />
          <audio ref={aVoice} preload="auto" src="/assets/audio/name-voice.mp3" />
          <audio ref={aAmb} preload="auto" loop src="/assets/audio/ambience.mp3" />
        </div>
      )}

      {showSound && (
        <button className="sound-toggle" type="button" aria-label="كتم / تشغيل الصوت" onClick={toggleMute}>
          <span className="sound-toggle__icon">{muted ? "🔇" : "🔊"}</span>
        </button>
      )}
    </>
  );
}
