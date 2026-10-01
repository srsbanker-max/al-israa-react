import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import Store from "../lib/store.js";
import { API_BASE } from "../lib/apiClient.js";
import { jsonStoreGet } from "../lib/jsonStore.js";
import {
  REVIEWS_EVENT,
  REVIEWS_STORE_KEY,
  RATING_LEVELS,
  makeCaptchaCode,
  publishedReviews,
  reviewsSummary,
  ratingMeta,
  starGlyphs,
  initialFromName,
} from "../lib/reviews.js";

function Stars({ value }) {
  return <span className="rv__stars" aria-hidden="true">{starGlyphs(value)}</span>;
}

function drawCaptcha(canvas, code) {
  if (!canvas || !code) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#1c2c72";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(201,160,64,.45)";
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * w, Math.random() * h);
    ctx.lineTo(Math.random() * w, Math.random() * h);
    ctx.stroke();
  }
  const gap = w / (code.length + 1);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < code.length; i += 1) {
    ctx.save();
    ctx.translate(gap * (i + 1), h / 2 + (Math.random() * 8 - 4));
    ctx.rotate((Math.random() - 0.5) * 0.35);
    ctx.font = "bold 22px Tahoma, sans-serif";
    ctx.fillStyle = i % 2 ? "#c9a040" : "#f5f0d8";
    ctx.fillText(code[i], 0, 0);
    ctx.restore();
  }
}

export default function Testimonials() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const t = home.testimonials || {};
  const quotes = Array.isArray(t.quotes) ? t.quotes : [];

  const [reviews, setReviews] = useState(() => Store.getReviews());
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const [captcha, setCaptcha] = useState(() => makeCaptchaCode());
  const [captchaIn, setCaptchaIn] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const canvasRef = useRef(null);

  useEffect(() => {
    let alive = true;
    jsonStoreGet(REVIEWS_STORE_KEY).then((raw) => {
      if (!alive || raw == null) return;
      Store.saveReviews(raw, true);
      setReviews(Store.getReviews());
    }).catch(() => {});
    fetch(API_BASE + "/reviews.php").then((r) => r.json()).then((json) => {
      if (!alive || !json || !json.success) return;
      Store.saveReviews(json.data, true);
      setReviews(Store.getReviews());
    }).catch(() => {});
    const refresh = () => setReviews(Store.getReviews());
    window.addEventListener(REVIEWS_EVENT, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener(REVIEWS_EVENT, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    drawCaptcha(canvasRef.current, captcha);
  }, [captcha]);

  function refreshCaptcha() {
    setCaptcha(makeCaptchaCode());
    setCaptchaIn("");
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (honeypot) return;
    if (name.trim().length < 2) {
      setErr(en ? "Please enter your full name." : "يرجى إدخال الاسم الكامل.");
      return;
    }
    if (text.trim().length < 8) {
      setErr(en ? "Please write a short opinion." : "يرجى كتابة رأيك بوضوح.");
      return;
    }
    if (captchaIn.trim().toUpperCase() !== captcha) {
      setErr(en ? "The verification code is incorrect." : "كود التحقق غير صحيح.");
      refreshCaptcha();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(API_BASE + "/reviews.php", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          name: name.trim(),
          role: role.trim(),
          stars,
          text: text.trim(),
          website: honeypot,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!json || !json.success) throw new Error((json && json.error) || "");
      const next = [json.data].concat(Store.getReviews().filter((r) => r.id !== json.data.id));
      Store.saveReviews(next);
      setReviews(Store.getReviews());
      setName("");
      setRole("");
      setStars(5);
      setText("");
      setCaptchaIn("");
      refreshCaptcha();
      setMsg(en ? "Thank you. Your review is now on the homepage." : "شكرًا لك. نُشر تقييمك على الصفحة الرئيسية.");
    } catch (_) {
      setErr(en ? "Could not send the review. Please try again." : "تعذّر إرسال التقييم. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  const pub = publishedReviews(reviews);
  const summary = reviewsSummary(pub);

  return (
    <section id="reviews" className="section reviews">
      <span id="testimonials" className="reviews__anchor" />
      <div className="container">
        <Reveal className="section__head section__head--center">
          <span className="eyebrow">{homeText("testimonials", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("testimonials", "title", en, home)}</h2>
        </Reveal>

        {summary.count > 0 && (
          <div className="rv__result">
            <div className="rv__result-score">
              <b>{summary.avg.toFixed(1)}</b>
              <Stars value={Math.round(summary.avg)} />
            </div>
            <p>
              {en
                ? `Overall rating from ${summary.count} review${summary.count === 1 ? "" : "s"}.`
                : `التقييم العام من ${summary.count} رأيًا منشورًا.`}
            </p>
          </div>
        )}

        <div className="cards rv__cards">
          {pub.map((r) => {
            const meta = ratingMeta(r.stars);
            return (
              <Reveal as="figure" className="quote rv__card" key={r.id}>
                <div className="rv__card-rate">
                  <Stars value={r.stars} />
                  <span>{en ? meta.en : meta.ar}</span>
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>
                  <span className="quote__avatar">{initialFromName(r.name)}</span>
                  <div>
                    <strong>{r.name}</strong>
                    <span>{r.role || (en ? "Visitor" : "زائر")}</span>
                  </div>
                </figcaption>
              </Reveal>
            );
          })}
          {quotes.map((q) => (
            <Reveal as="figure" className="quote" key={q.id || q.name}>
              <blockquote>{en ? q.en : q.ar}</blockquote>
              <figcaption>
                <span className="quote__avatar">{q.a}</span>
                <div>
                  <strong>{en ? (q.nameEn || q.name) : q.name}</strong>
                  <span>{en ? (q.whoEn || q.who) : q.who}</span>
                </div>
              </figcaption>
            </Reveal>
          ))}
        </div>

        {!pub.length && !quotes.length && (
          <p className="rv__empty">{en ? "Be the first to share your experience." : "كن أول من يشارك تجربته مع المقرأة."}</p>
        )}

        <form id="review-form" className="rv-form" onSubmit={onSubmit}>
          <h3>{en ? "Share your experience" : "شاركنا تجربتك ورأيك"}</h3>
          <div className="rv-form__row">
            <label className="rv-field">
              <span>{en ? "Full name" : "الاسم الكامل"} *</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder={en ? "Your name" : "محمد عبدالله"} />
            </label>
            <label className="rv-field">
              <span>{en ? "Role / organization" : "الصفة / الجهة"}</span>
              <input value={role} onChange={(e) => setRole(e.target.value)} maxLength={80} placeholder={en ? "Teacher / director" : "معلم / مدير جمعية"} />
            </label>
          </div>
          <label className="rv-field">
            <span>{en ? "Rating" : "التقييم"}</span>
            <select value={stars} onChange={(e) => setStars(Number(e.target.value))}>
              {RATING_LEVELS.map((r) => (
                <option key={r.stars} value={r.stars}>
                  {starGlyphs(r.stars)} {en ? r.en : r.ar}
                </option>
              ))}
            </select>
          </label>
          <label className="rv-field">
            <span>{en ? "Your opinion" : "نص الرأي"} *</span>
            <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} required maxLength={1200} placeholder={en ? "Write your opinion here…" : "اكتب رأيك هنا…"} />
          </label>
          <div className="rv-captcha" aria-label={en ? "Human verification" : "كود التحقق البشري"}>
            <span className="rv-field__lbl">{en ? "Verification code" : "كود التحقق البشري"} *</span>
            <div className="rv-captcha__row">
              <canvas ref={canvasRef} className="rv-captcha__code" width="132" height="44" />
              <button type="button" className="rv-captcha__refresh" onClick={refreshCaptcha}>
                {en ? "Refresh code" : "تحديث الكود"}
              </button>
              <input
                value={captchaIn}
                onChange={(e) => setCaptchaIn(e.target.value)}
                maxLength={8}
                autoComplete="off"
                placeholder={en ? "Enter the code" : "أدخل الرموز"}
                required
              />
            </div>
          </div>
          <input className="rv-hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} aria-hidden="true" />
          {err && <p className="rv-form__err">{err}</p>}
          {msg && <p className="rv-form__ok">{msg}</p>}
          <button type="submit" className="btn btn--gold rv-form__send" disabled={busy}>
            {busy ? (en ? "Sending…" : "جاري الإرسال…") : (en ? "Submit review" : "إرسال التقييم")}
          </button>
        </form>
      </div>
    </section>
  );
}
