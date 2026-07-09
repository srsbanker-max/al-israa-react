import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { askChatbot, isChatbotConfigured } from "../lib/chatbot.js";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function ChatWidget({ settings = {} }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const c = home.chat || {};
  const quick = Array.isArray(c.quick) ? c.quick : [];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const aiOn = isChatbotConfigured();

  const waNumber = String(settings.whatsapp || settings.phone || "").replace(/[^\d]/g, "");
  const waLink = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(en ? "Hello, I'd like to know more about the academy." : "السلام عليكم، أرغب بمعرفة المزيد عن المقرأة.")}`
    : "#contact";

  useEffect(() => {
    if (open && msgs.length === 0) {
      setMsgs([{
        from: "bot",
        text: homeText("chat", "greeting", en, home),
      }]);
    }
  }, [open, msgs.length, en, home]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [msgs, open, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  async function sendQuestion(text) {
    const q = String(text || "").trim();
    if (!q || loading) return;

    const userMsg = { from: "user", text: q };
    setMsgs((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const answer = await askChatbot(q, [...msgs, userMsg], en);
      setMsgs((m) => [...m, { from: "bot", text: answer || (en ? "Sorry, I couldn't answer that." : "عذرًا، لم أتمكن من الإجابة.") }]);
    } catch {
      setMsgs((m) => [...m, {
        from: "bot",
        text: en ? "Something went wrong. Please try WhatsApp." : "حدث خطأ. جرّب التواصل عبر واتساب.",
      }]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    sendQuestion(input);
  }

  return (
    <div className={"chatw" + (open ? " open" : "")}>
      {open && (
        <div className="chatw__panel" role="dialog" aria-label="المحادثة">
          <div className="chatw__head">
            <div className="chatw__head-info">
              <span className="chatw__avatar">۝</span>
              <div>
                <strong>{homeText("chat", "title", en, home)}</strong>
                <span className="chatw__status">
                  {loading ? (en ? "Typing…" : "يكتب…") : aiOn ? (en ? "AI · Online" : "ذكاء اصطناعي · متصل") : (en ? "Online now" : "متصل الآن")}
                </span>
              </div>
            </div>
            <button className="chatw__x" onClick={() => setOpen(false)} aria-label="إغلاق">✕</button>
          </div>

          <div className="chatw__body" ref={bodyRef}>
            {msgs.map((m, i) => (
              <div key={i} className={"chatw__msg chatw__msg--" + m.from}>
                <p>{m.text}</p>
                {m.link && (
                  <a className="chatw__link" href={m.link} onClick={() => setOpen(false)}>{m.linkLabel} →</a>
                )}
              </div>
            ))}
            {loading && (
              <div className="chatw__msg chatw__msg--bot chatw__typing" aria-live="polite">
                <span /><span /><span />
              </div>
            )}
          </div>

          <div className="chatw__quick">
            {quick.map((q) => (
              <button key={q.id || q.en} type="button" disabled={loading} onClick={() => sendQuestion(en ? q.en : q.ar)}>
                {en ? q.en : q.ar}
              </button>
            ))}
          </div>

          <form className="chatw__input-row" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="chatw__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={homeText("chat", "placeholder", en, home)}
              disabled={loading}
              maxLength={500}
              aria-label={en ? "Message" : "رسالة"}
            />
            <button type="submit" className="chatw__send" disabled={loading || !input.trim()} aria-label={en ? "Send" : "إرسال"}>
              ➤
            </button>
          </form>

          <a className="chatw__wa" href={waLink} target={waLink.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
            <span className="chatw__wa-ic" aria-hidden="true">{WA_ICON}</span>
            {homeText("chat", "wa", en, home)}
          </a>
        </div>
      )}

      <button className="chatw__fab" onClick={() => setOpen((o) => !o)} aria-label={en ? "Chat" : "المحادثة"}>
        {open ? "✕" : <span className="chatw__fab-ic" aria-hidden="true">{WA_ICON}</span>}
      </button>
    </div>
  );
}

const WA_ICON = (
  <svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" aria-hidden="true">
    <path d="M16 3C9.4 3 4 8.4 4 15c0 2.1.6 4.2 1.6 6L4 29l8.2-1.6c1.8.9 3.8 1.4 5.8 1.4 6.6 0 12-5.4 12-12S22.6 3 16 3zm0 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-4.9 1 1-4.7-.3-.5c-1-1.6-1.5-3.4-1.5-5.3C4.9 9.5 9.9 4.9 16 4.9c5.6 0 10.1 4.5 10.1 10.1S21.6 24.8 16 24.8zm5.6-7.6c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-.7-1.7-1-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4z"/>
  </svg>
);
