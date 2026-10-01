import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { loadMedia } from "../lib/data.js";
import { getAudioObjectUrl } from "../lib/audioStorage.js";
import DriveAudioPlayer from "./DriveAudioPlayer.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import {
  MEDIA_CATS,
  mediaCatLabel,
  hasPlayableMedia,
  resolveAudioSource,
  resolveVideoSource,
  isGoogleDriveUrl,
  mediaFileCandidates,
  mediaActionLabel,
} from "../lib/media.js";

function AudioPlayer({ item, en }) {
  const source = useMemo(() => resolveAudioSource(item), [item]);
  const [src, setSrc] = useState("");
  const [status, setStatus] = useState(source.kind === "drive" ? "drive" : source.kind === "none" ? "none" : "loading");

  useEffect(() => {
    if (source.kind === "drive" || source.kind === "none") {
      setStatus(source.kind);
      return undefined;
    }

    let alive = true;
    let blobUrl = "";

    async function load() {
      try {
        if (source.kind === "idb") {
          blobUrl = await getAudioObjectUrl(source.ref);
          if (alive) { setSrc(blobUrl); setStatus("ready"); }
          return;
        }
        if (source.kind === "direct" && source.src) {
          if (alive) { setSrc(source.src); setStatus("ready"); }
          return;
        }
        if (alive) setStatus("error");
      } catch {
        if (alive) setStatus("error");
      }
    }

    load();
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [source]);

  if (source.kind === "drive") {
    return <DriveAudioPlayer source={source} en={en} />;
  }

  if (status === "none") return null;

  if (status === "loading") {
    return <p className="media__audio-hint">{en ? "Loading audio…" : "جارٍ تحميل الصوت…"}</p>;
  }

  if (status === "error" || (status === "ready" && !src)) {
    return (
      <p className="media__audio-err">
        {en
          ? "Could not load this audio. Re-upload the file from the admin media panel."
          : "تعذّر تشغيل الصوت. أعد رفع الملف من لوحة المركز الإعلامي."}
      </p>
    );
  }

  return (
    <>
      <audio className="media__audio" controls preload="metadata" src={src} playsInline autoPlay={false}>
        {en ? "Your browser does not support audio." : "متصفّحك لا يدعم تشغيل الصوت."}
      </audio>
      <p className="media__audio-hint">{en ? "Press ▶ to listen" : "اضغط ▶ للاستماع"}</p>
    </>
  );
}

function VideoPlayer({ item, en }) {
  const source = useMemo(() => resolveVideoSource(item), [item]);
  if (source.kind === "none") return null;

  if (source.kind === "youtube") {
    return (
      <div className="media__video">
        <iframe
          src={source.src}
          title={item.ar || item.en || "video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (source.kind === "drive") {
    return (
      <div className="media__video">
        <iframe
          src={source.previewUrl}
          title={item.ar || item.en || "video"}
          allow="autoplay"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <>
      <video className="media__video-el" controls preload="metadata" src={source.src} playsInline>
        {en ? "Your browser does not support video." : "متصفّحك لا يدعم تشغيل الفيديو."}
      </video>
      <p className="media__audio-hint">{en ? "Press ▶ to watch" : "اضغط ▶ للمشاهدة"}</p>
    </>
  );
}

function MediaEmbed({ item, en }) {
  const audio = resolveAudioSource(item);
  const video = resolveVideoSource(item);
  const playable = hasPlayableMedia(item);
  const openHref = mediaFileCandidates(item).find((u) => /^https?:\/\//i.test(u) && !isGoogleDriveUrl(u)) || "";

  return (
    <>
      {audio.kind !== "none" && <AudioPlayer item={item} en={en} />}
      {video.kind !== "none" && <VideoPlayer item={item} en={en} />}
      {!playable && (
        <p className="media__audio-err">
          {en
            ? "No playable file yet. Upload audio or video from the admin media panel."
            : "لا يوجد ملف للتشغيل. ارفع صوتًا أو فيديو من لوحة المركز الإعلامي."}
        </p>
      )}
      {openHref && video.kind !== "youtube" && (
        <a className="btn btn--gold-outline btn--sm media__open" href={openHref} target="_blank" rel="noopener noreferrer">
          {en ? "Open link" : "فتح الرابط ↗"}
        </a>
      )}
    </>
  );
}

function ListenModal({ item, en, onClose }) {
  useEffect(() => {
    document.body.classList.add("modal-open");
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="modal">
      <div className="modal__overlay" onClick={onClose} />
      <div className="modal__box modal__box--wide media__listen" role="dialog" aria-modal="true" aria-labelledby="mediaListenTitle">
        <button type="button" className="modal__x" aria-label={en ? "Close" : "إغلاق"} onClick={onClose}>✕</button>
        <span className="media__badge">{mediaCatLabel(item.cat, en)}</span>
        <h3 id="mediaListenTitle">{en ? (item.en || item.ar) : item.ar}</h3>
        {(en ? item.enT : item.arT) ? <p className="modal__sub">{en ? (item.enT || item.arT) : item.arT}</p> : null}
        <MediaEmbed item={item} en={en} />
      </div>
    </div>,
    document.body
  );
}

export default function MediaCenter() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [cat, setCat] = useState("all");
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadMedia().then((d) => { if (alive) { setItems(Array.isArray(d) ? d : []); setLoaded(true); } });
    const onFocus = () => refresh();
    refresh();
    window.addEventListener("focus", onFocus);
    window.addEventListener("israa-media-update", onFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("israa-media-update", onFocus);
    };
  }, []);

  const visible = cat === "all" ? items : items.filter((i) => i.cat === cat);

  function openItem(it, e) {
    e?.stopPropagation?.();
    setOpen(it);
  }

  return (
    <section id="media" className="section media">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("media", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("media", "title", en, home)}</h2>
          <p className="section__lead">{homeText("media", "lead", en, home)}</p>
        </Reveal>

        <div className="media__tabs">
          {MEDIA_CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={"media__tab" + (cat === c.id ? " active" : "")}
              onClick={() => setCat(c.id)}
            >
              {en ? c.en : c.ar}
            </button>
          ))}
        </div>

        <div className="media__grid">
          {!loaded ? (
            <p className="schedule__empty">{en ? "Loading…" : "جارٍ التحميل…"}</p>
          ) : !visible.length ? (
            <p className="schedule__empty">{en ? "Content will be added soon." : "سيُضاف المحتوى قريبًا بإذن الله."}</p>
          ) : visible.map((it) => (
            <article
              className="card media__tile"
              key={it.id || (en ? it.en : it.ar)}
              onClick={(e) => openItem(it, e)}
            >
              <div className="card__icon">{it.icon || "📻"}</div>
              <span className="media__badge">{mediaCatLabel(it.cat, en)}</span>
              <h3 className="card__title">{en ? (it.en || it.ar) : it.ar}</h3>
              {(en ? it.enT : it.arT) ? <p className="card__text">{en ? (it.enT || it.arT) : it.arT}</p> : null}
              <button
                type="button"
                className="btn btn--gold btn--sm media__tile-btn"
                onClick={(e) => openItem(it, e)}
              >
                {mediaActionLabel(it, en)}
              </button>
            </article>
          ))}
        </div>
      </div>
      {open ? <ListenModal item={open} en={en} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}
