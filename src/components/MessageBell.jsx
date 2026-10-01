import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadMessages } from "../lib/data.js";
import {
  fmtMsgTime,
  markMessagesSeen,
  notifyMessagesUpdate,
  unreadIncomingMessages,
} from "../lib/messageNotifs.js";

/**
 * جرس تنبيه الرسائل في الشريط العلوي.
 * viewerSide: "student" | "supervisor"
 */
export default function MessageBell({
  viewerId,
  viewerSide = "supervisor",
  students = [],
  onOpen,
}) {
  const [messages, setMessages] = useState([]);
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const wrapRef = useRef(null);

  const studentIds = useMemo(
    () => (students || []).map((s) => String(s.id)).filter(Boolean),
    [students]
  );

  const reload = useCallback(async () => {
    const list = await loadMessages();
    setMessages(list || []);
  }, []);

  useEffect(() => {
    reload();
    const onUp = () => { reload(); setTick((n) => n + 1); };
    window.addEventListener("israa-messages-update", onUp);
    window.addEventListener("focus", onUp);
    const t = setInterval(reload, 20000);
    return () => {
      window.removeEventListener("israa-messages-update", onUp);
      window.removeEventListener("focus", onUp);
      clearInterval(t);
    };
  }, [reload]);

  const unread = useMemo(() => {
    void tick;
    return unreadIncomingMessages(messages, { viewerSide, viewerId, studentIds });
  }, [messages, viewerSide, viewerId, studentIds, tick]);

  const preview = useMemo(() => {
    const nameOf = (id) => {
      const s = (students || []).find((x) => String(x.id) === String(id));
      return s?.name || (viewerSide === "student" ? "المعلّم" : "طالب");
    };
    return unread
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 8)
      .map((m) => ({
        ...m,
        label: viewerSide === "student" ? "المعلّم" : nameOf(m.studentId),
      }));
  }, [unread, students, viewerSide]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  function markAll() {
    markMessagesSeen(viewerId, unread.map((m) => m.id));
    setTick((n) => n + 1);
    notifyMessagesUpdate();
  }

  function openItem(m) {
    markMessagesSeen(viewerId, [m.id]);
    setTick((n) => n + 1);
    notifyMessagesUpdate();
    setOpen(false);
    onOpen?.(m.studentId);
  }

  const count = unread.length;

  return (
    <div className="notif msg-bell" ref={wrapRef}>
      <button
        className="notif__btn"
        type="button"
        aria-label="تنبيهات الرسائل"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        title="الرسائل"
      >
        💬{count > 0 && <span className="notif__badge">{count > 9 ? "9+" : count}</span>}
      </button>
      {open && (
        <div className="notif__panel">
          <div className="notif__head">
            <b>الرسائل</b>
            {count > 0 && (
              <button type="button" className="notif__mark" onClick={(e) => { e.stopPropagation(); markAll(); }}>
                تحديد الكل كمقروء
              </button>
            )}
          </div>
          <div className="notif__list">
            {!preview.length ? (
              <div className="notif__empty">لا توجد رسائل جديدة.</div>
            ) : (
              preview.map((m) => (
                <button
                  type="button"
                  className="notif__item is-new msg-bell__item"
                  key={m.id}
                  onClick={() => openItem(m)}
                >
                  <div className="notif__ic">💬</div>
                  <div className="notif__body">
                    <b>{m.label}</b>
                    <span className="notif__meta">{m.text}</span>
                    <span className="notif__when">{fmtMsgTime(m.date)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="notif__foot">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpen?.("");
              }}
            >
              فتح صندوق الرسائل
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
