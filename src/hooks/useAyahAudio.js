import { useEffect, useRef } from "react";
import { ayahPlayPlan } from "../lib/ayahTiming.js";
import { nextAyahAudioSrc } from "../lib/mushafPlayer.js";

export default function useAyahAudio({
  playing,
  ayah,
  clipSrc,
  surahSrc,
  tRow,
  ayahs,
  setAyah,
  setPlaying,
  enabled = true,
  replayKey = 0,
  onFinishAyah,
  unitLast = 0,
}) {
  const audioRef = useRef(null);
  const endAt = useRef(0);
  const playGen = useRef(0);
  const lock = useRef(false);
  const whole = useRef(false);
  const ayahsRef = useRef(ayahs);
  const ayahRef = useRef(ayah);
  const lastRef = useRef(unitLast);
  const finishRef = useRef(onFinishAyah);
  ayahsRef.current = ayahs;
  ayahRef.current = ayah;
  lastRef.current = unitLast || ayah;
  finishRef.current = onFinishAyah;

  useEffect(() => {
    lock.current = false;
  }, [ayah]);

  useEffect(() => {
    if (!playing) audioRef.current?.pause();
  }, [playing]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !playing || !enabled || !ayah) return;
    const n = ++playGen.current;
    const plan = ayahPlayPlan({ clipSrc, surahSrc, tRow });
    endAt.current = plan.endAt;
    whole.current = plan.whole;

    function startPlay() {
      if (n !== playGen.current) return;
      if (el.src !== plan.src) el.src = plan.src;
      const seekNow = () => {
        if (n !== playGen.current) return;
        if (plan.seek > 0.05) {
          try { el.currentTime = plan.seek; } catch (_) { /* ignore */ }
        } else if (el.currentTime > 0.2 && !plan.endAt) {
          try { el.currentTime = 0; } catch (_) { /* ignore */ }
        }
      };
      if (el.readyState >= 1) seekNow();
      else el.addEventListener("loadedmetadata", seekNow, { once: true });
      el.play().catch((err) => stopUnlessRecovering(err, n));
    }

    startPlay();
  }, [playing, ayah, clipSrc, surahSrc, tRow?.start_time, tRow?.end_time, enabled, setPlaying, replayKey]);

  function finishAyah() {
    if (lock.current) return;
    lock.current = true;
    if (finishRef.current) {
      finishRef.current();
    } else {
      const next = (ayahsRef.current || []).find((a) => a.ayah > lastRef.current);
      if (next) setAyah(next.ayah);
      else setPlaying(false);
    }
    window.setTimeout(() => { lock.current = false; }, 160);
  }

  function onTime() {
    const el = audioRef.current;
    if (!el || !endAt.current) return;
    if (el.currentTime >= endAt.current - 0.08) {
      el.pause();
      endAt.current = 0;
      finishAyah();
    }
  }

  function onEnded() {
    if (endAt.current) return;
    if (whole.current) {
      setPlaying(false);
      return;
    }
    finishAyah();
  }

  function onError() {
    const el = audioRef.current;
    if (!el) return;
    const next = nextAyahAudioSrc(el.currentSrc || el.src);
    if (!next) {
      setPlaying(false);
      return;
    }
    const n = playGen.current;
    el.src = next;
    el.play().catch((err) => stopUnlessRecovering(err, n));
  }

  /* A failed source is retried from the next mirror in onError, and switching src aborts the
     pending play(); only a real refusal (e.g. autoplay blocked) should stop playback. */
  function stopUnlessRecovering(err, n) {
    if (n !== playGen.current) return;
    const name = err && err.name;
    if (name === "AbortError") return;
    const el = audioRef.current;
    if (name === "NotSupportedError" && el && nextAyahAudioSrc(el.currentSrc || el.src)) return;
    setPlaying(false);
  }

  return { audioRef, onTime, onEnded, onError };
}
