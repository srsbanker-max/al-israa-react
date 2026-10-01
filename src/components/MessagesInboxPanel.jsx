import { useCallback, useEffect, useMemo, useState } from "react";
import Store from "../lib/store.js";
import { persistLocal, apiAdd } from "../lib/persist.js";
import { loadMessages } from "../lib/data.js";
import {
  buildMessageThreads,
  fmtMsgTime,
  getSeenMessageIds,
  markMessagesSeen,
  notifyMessagesUpdate,
  unreadIncomingMessages,
} from "../lib/messageNotifs.js";

/**
 * صندوق رسائل مستقل — للمعلّم / المشرف / الطالب.
 * viewerSide: "supervisor" | "student"
 */
export default function MessagesInboxPanel({
  students = [],
  viewerId = "",
  viewerSide = "supervisor",
  toast,
  title,
  subtitle,
  initialStudentId = "",
}) {
  const [messages, setMessages] = useState([]);
  const [selId, setSelId] = useState(initialStudentId || "");
  const [reply, setReply] = useState("");
  const [seenTick, setSeenTick] = useState(0);

  const studentIds = useMemo(
    () => (students || []).map((s) => String(s.id)).filter(Boolean),
    [students]
  );

  const reload = useCallback(async () => {
    const list = await loadMessages();
    const scoped = viewerSide === "student"
      ? (list || []).filter((m) => String(m.studentId) === String(viewerId))
      : (list || []).filter((m) => studentIds.includes(String(m.studentId)));
    setMessages(scoped);
  }, [viewerSide, viewerId, studentIds]);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    const onUp = () => reload();
    window.addEventListener("israa-messages-update", onUp);
    window.addEventListener("focus", onUp);
    const t = setInterval(onUp, 15000);
    return () => {
      window.removeEventListener("israa-messages-update", onUp);
      window.removeEventListener("focus", onUp);
      clearInterval(t);
    };
  }, [reload]);

  useEffect(() => {
    if (initialStudentId) setSelId(initialStudentId);
  }, [initialStudentId]);

  const threads = useMemo(
    () => buildMessageThreads(messages, students),
    [messages, students]
  );

  const unreadByStudent = useMemo(() => {
    void seenTick;
    const unread = unreadIncomingMessages(messages, { viewerSide, viewerId, studentIds });
    const map = {};
    unread.forEach((m) => {
      const id = String(m.studentId);
      map[id] = (map[id] || 0) + 1;
    });
    return map;
  }, [messages, viewerSide, viewerId, studentIds, seenTick]);

  const active = useMemo(
    () => threads.find((t) => t.studentId === selId) || null,
    [threads, selId]
  );

  const activeStudent = useMemo(
    () => (students || []).find((s) => String(s.id) === String(selId)) || null,
    [students, selId]
  );

  useEffect(() => {
    if (!selId || !viewerId) return;
    const ids = messages
      .filter((m) => String(m.studentId) === String(selId))
      .filter((m) => m.from === (viewerSide === "student" ? "supervisor" : "student"))
      .map((m) => m.id);
    if (!ids.length) return;
    const before = getSeenMessageIds(viewerId).length;
    markMessagesSeen(viewerId, ids);
    if (getSeenMessageIds(viewerId).length !== before) {
      setSeenTick((n) => n + 1);
      notifyMessagesUpdate();
    }
  }, [selId, messages, viewerId, viewerSide]);

  function openThread(id) {
    setSelId(id);
    setReply("");
  }

  function send() {
    const text = reply.trim();
    if (!text) return;
    const studentId = viewerSide === "student" ? viewerId : selId;
    if (!studentId) {
      toast?.("اختر محادثة أولًا");
      return;
    }
    const entry = {
      studentId,
      from: viewerSide === "student" ? "student" : "supervisor",
      text,
      date: new Date().toISOString(),
    };
    persistLocal(
      () => Store.addMessage(entry),
      () => apiAdd("messages", entry)
    );
    notifyMessagesUpdate();
    setReply("");
    reload();
    toast?.(viewerSide === "student" ? "تم إرسال الرسالة" : "تم إرسال الرد");
  }

  const panelTitle = title || (viewerSide === "student" ? "رسائل المعلّم" : "صندوق الرسائل");
  const panelSub = subtitle || (
    viewerSide === "student"
      ? "اقرأ رسائل معلّمك وردّ عليها من هنا مباشرة."
      : "رسائل الطلاب الواردة — اقرأ واردّ دون الدخول لملف الطالب."
  );

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{panelTitle}</h2>
        <p className="muted">{panelSub}</p>
      </div>

      <div className="msg-inbox">
        {viewerSide !== "student" && (
          <div className="admin-card msg-inbox__list">
            <h3 style={{ marginTop: 0 }}>المحادثات</h3>
            {!threads.length ? (
              <p className="schedule__empty">لا توجد رسائل بعد.</p>
            ) : (
              <ul className="msg-inbox__threads">
                {threads.map((t) => {
                  const n = unreadByStudent[t.studentId] || 0;
                  return (
                    <li key={t.studentId}>
                      <button
                        type="button"
                        className={"msg-inbox__thread" + (selId === t.studentId ? " is-active" : "") + (n ? " has-unread" : "")}
                        onClick={() => openThread(t.studentId)}
                      >
                        <span className="msg-inbox__avatar">{(t.studentName || "?").trim().charAt(0)}</span>
                        <span className="msg-inbox__meta">
                          <b>{t.studentName}</b>
                          <span className="muted">{t.lastText || "—"}</span>
                          <span className="msg-inbox__time">{fmtMsgTime(t.lastDate)}</span>
                        </span>
                        {n > 0 && <span className="badge">{n}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="admin-card msg-inbox__chat">
          {viewerSide !== "student" && !active ? (
            <p className="schedule__empty">اختر محادثة من القائمة لقراءتها والرد عليها.</p>
          ) : (
            <>
              <div className="msg-inbox__head">
                <h3 style={{ margin: 0 }}>
                  {viewerSide === "student"
                    ? "محادثتك مع المعلّم"
                    : (activeStudent?.name || active?.studentName || "طالب")}
                </h3>
                {activeStudent?.program && (
                  <span className="muted">{activeStudent.program}</span>
                )}
              </div>
              <div className="msg-thread msg-thread--inbox">
                {!(active?.messages?.length || (viewerSide === "student" && messages.length)) ? (
                  <p className="schedule__empty">
                    {viewerSide === "student"
                      ? "ابدأ المحادثة — اكتب رسالتك بالأسفل."
                      : "لا رسائل في هذه المحادثة بعد."}
                  </p>
                ) : (
                  (viewerSide === "student" ? messages : active.messages)
                    .slice()
                    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
                    .map((m) => {
                      const mine = m.from === viewerSide || (viewerSide === "supervisor" && m.from === "supervisor");
                      const who = viewerSide === "student"
                        ? (m.from === "student" ? "أنا" : "المعلّم")
                        : (m.from === "supervisor" ? "أنا" : (activeStudent?.name || active?.studentName || "الطالب"));
                      return (
                        <div className={"msg msg--" + (mine ? "me" : "sup")} key={m.id}>
                          <div className="msg__bubble">
                            <span className="msg__who">{who}</span>
                            <p>{m.text}</p>
                            <span className="msg__time">{fmtMsgTime(m.date)}</span>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
              <div className="msg-form">
                <textarea
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={viewerSide === "student" ? "اكتب رسالة لمعلّمك…" : "اكتب ردًّا للطالب…"}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button type="button" className="btn btn--gold btn--sm" onClick={send}>إرسال</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
