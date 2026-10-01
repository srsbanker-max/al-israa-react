/* تنبيهات الرسائل — تتبّع المقروء محليًا دون عمود في قاعدة البيانات */

const PREFIX = "israa_seen_msgs:";

export function messageSeenKey(viewerId) {
  return PREFIX + String(viewerId || "anon");
}

export function getSeenMessageIds(viewerId) {
  try {
    const raw = localStorage.getItem(messageSeenKey(viewerId));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

export function setSeenMessageIds(viewerId, ids) {
  try {
    const unique = Array.from(new Set((ids || []).map(String)));
    localStorage.setItem(messageSeenKey(viewerId), JSON.stringify(unique.slice(-500)));
  } catch {
    /* ignore */
  }
}

export function markMessagesSeen(viewerId, messageIds) {
  const next = getSeenMessageIds(viewerId);
  let changed = false;
  (messageIds || []).forEach((id) => {
    const s = String(id || "");
    if (!s || next.includes(s)) return;
    next.push(s);
    changed = true;
  });
  if (changed) setSeenMessageIds(viewerId, next);
  return next;
}

export function notifyMessagesUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("israa-messages-update"));
  }
}

/** الطرف المقابل في المحادثة */
export function oppositeSide(viewerSide) {
  return viewerSide === "student" ? "supervisor" : "student";
}

/**
 * رسائل واردة غير مقروءة.
 * @param {object[]} messages
 * @param {{ viewerSide: 'student'|'supervisor', viewerId: string, studentIds?: string[] }} opts
 */
export function unreadIncomingMessages(messages, { viewerSide, viewerId, studentIds } = {}) {
  const seen = new Set(getSeenMessageIds(viewerId));
  const fromWanted = oppositeSide(viewerSide);
  const allow = studentIds ? new Set((studentIds || []).map(String)) : null;
  return (messages || []).filter((m) => {
    if (!m || !m.id) return false;
    if (m.from !== fromWanted) return false;
    if (allow && !allow.has(String(m.studentId))) return false;
    if (viewerSide === "student" && String(m.studentId) !== String(viewerId)) return false;
    return !seen.has(String(m.id));
  });
}

export function unreadCount(messages, opts) {
  return unreadIncomingMessages(messages, opts).length;
}

/** تجميع محادثات حسب الطالب */
export function buildMessageThreads(messages, students = []) {
  const nameOf = (id) => {
    const s = (students || []).find((x) => String(x.id) === String(id));
    return s?.name || "طالب";
  };
  const map = new Map();
  (messages || []).forEach((m) => {
    const sid = String(m.studentId || "");
    if (!sid) return;
    if (!map.has(sid)) {
      map.set(sid, {
        studentId: sid,
        studentName: nameOf(sid),
        messages: [],
        lastDate: "",
        lastText: "",
        lastFrom: "",
      });
    }
    const t = map.get(sid);
    t.messages.push(m);
  });
  const threads = Array.from(map.values()).map((t) => {
    t.messages.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const last = t.messages[t.messages.length - 1];
    t.lastDate = last?.date || "";
    t.lastText = last?.text || "";
    t.lastFrom = last?.from || "";
    t.studentName = nameOf(t.studentId) || t.studentName;
    return t;
  });
  threads.sort((a, b) => String(b.lastDate).localeCompare(String(a.lastDate)));
  return threads;
}

export function fmtMsgTime(d) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleString("ar-EG", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d;
  }
}
