import { useEffect, useMemo, useState } from "react";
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
  youtubeEmbedUrl,
  isDirectVideoUrl,
  normalizeAudioUrl,
  hasPlayableAudio,
  resolveAudioSource,
  extractGoogleDriveId,
  googleDrivePreviewUrl,
  googleDriveViewUrl,
  googleDriveStreamUrl,
  mediaAudioCandidates,
  isGoogleDriveUrl,
} from "../lib/media.js";

function AudioPlayer({ item, en }) {
  const source = useMemo(() => resolveAudioSource(item), [item]);
  const [src, setSrc] = useState("");
  const [status, setStatus] = useState(source.kind === "drive" ? "drive" : "loading");

  useEffect(() => {
    if (source.kind === "drive" || source.kind === "none") return;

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

  if (status === "loading") {
    return <p className="media__audio-hint">{en ? "Loading audio…" : "جارٍ تحميل الصوت…"}</p>;
  }

  if (status === "error" || !src) {
    const driveId = mediaAudioCandidates(item).map(extractGoogleDriveId).find(Boolean);
    if (driveId) {
      return (
        <DriveAudioPlayer
          source={{
            driveId,
            previewUrl: googleDrivePreviewUrl(driveId),
            streamUrl: googleDriveStreamUrl(driveId),
            viewUrl: googleDriveViewUrl(driveId),
          }}
          en={en}
        />
      );
    }
    const httpFallback = normalizeAudioUrl(item.link || item.audio || "");
    return (
      <>
        <p className="media__audio-err">
          {en
            ? "Could not load this audio. Try a Google Drive link or re-upload the MP3."
            : "تعذّر تحميل الصوت. جرّب رابط Google Drive أو أعد رفع MP3 من الإدارة."}
        </p>
        {/^https?:\/\//i.test(httpFallback) && !extractGoogleDriveId(httpFallback) && (
          <a className="btn btn--gold-outline btn--sm media__open" href={httpFallback} target="_blank" rel="noopener noreferrer">
            {en ? "Open audio link" : "فتح رابط الصوت ↗"}
          </a>
        )}
      </>
    );
  }

  function onAudioError() {
    const driveId = mediaAudioCandidates(item).map(extractGoogleDriveId).find(Boolean);
    setStatus(driveId ? "drive" : "error");
  }

  if (status === "drive") {
    const driveId = mediaAudioCandidates(item).map(extractGoogleDriveId).find(Boolean);
    if (driveId) {
      return (
        <DriveAudioPlayer
          source={{
            driveId,
            previewUrl: googleDrivePreviewUrl(driveId),
            streamUrl: googleDriveStreamUrl(driveId),
            viewUrl: googleDriveViewUrl(driveId),
          }}
          en={en}
        />
      );
    }
  }

  return (
    <>
      <audio
        className="media__audio"
        controls
        preload="metadata"
        src={src}
        onError={onAudioError}
      >
        {en ? "Your browser does not support audio." : "متصفّحك لا يدعم تشغيل الصوت."}
      </audio>
      <p className="media__audio-hint">{en ? "Press ▶ to listen" : "اضغط ▶ للاستماع للمحاضرة"}</p>
    </>
  );
}

function MediaEmbed({ item, en }) {
  const embed = youtubeEmbedUrl(item.video);
  const openHref = (item.link || "").trim();
  const hasAudio = hasPlayableAudio(item);

  return (
    <>
      {hasAudio && <AudioPlayer item={item} en={en} />}
      {embed && (
        <div className="media__video">
          <iframe
            src={embed}
            title={item.ar || item.en || "video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
      {item.video && !embed && isDirectVideoUrl(item.video) && (
        <video className="media__video-el" controls preload="metadata" src={item.video} />
      )}
      {openHref && !isGoogleDriveUrl(openHref) && !hasAudio && (
        <a className="btn btn--gold-outline btn--sm media__open" href={openHref} target="_blank" rel="noopener noreferrer">
          {en ? "Open link" : "فتح الرابط ↗"}
        </a>
      )}
    </>
  );
}

export default function MediaCenter() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [cat, setCat] = useState("all");
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadMedia().then((d) => { if (alive) { setItems(Array.isArray(d) ? d : []); setLoaded(true); } });
    refresh();
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => { alive = false; window.removeEventListener("focus", onFocus); };
  }, []);

  const visible = cat === "all" ? items : items.filter((i) => i.cat === cat);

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

        <div className="cards">
          {!loaded ? (
            <p className="schedule__empty">{en ? "Loading…" : "جارٍ التحميل…"}</p>
          ) : !visible.length ? (
            <p className="schedule__empty">{en ? "Content will be added soon." : "سيُضاف المحتوى قريبًا بإذن الله."}</p>
          ) : visible.map((it) => (
            <Reveal as="article" className="card media__card" key={it.id || (en ? it.en : it.ar)}>
              <div className="card__icon">{it.icon || "📻"}</div>
              <span className="media__badge">{mediaCatLabel(it.cat, en)}</span>
              <h3 className="card__title">{en ? (it.en || it.ar) : it.ar}</h3>
              <p className="card__text">{en ? (it.enT || it.arT) : it.arT}</p>
              <MediaEmbed item={it} en={en} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
