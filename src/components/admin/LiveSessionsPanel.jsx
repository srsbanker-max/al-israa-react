import { useEffect, useMemo, useState } from "react";
import Store from "../../lib/store.js";
import { loadDeputies } from "../../lib/data.js";
import {
  sessionUserId,
  fetchLiveSessionMap,
  isLiveSessionOnline,
  kickLiveSession,
} from "../../lib/sessionGuard.js";

const KIND = {
  admin: "مشرف عام",
  deputy: "نائب مشرف",
  teacher: "معلّم",
  student: "طالب",
};

function fmtAgo(at) {
  const n = Number(at || 0);
  if (!n) return "—";
  const sec = Math.max(0, Math.round((Date.now() - n) / 1000));
  if (sec < 15) return "الآن";
  if (sec < 60) return "قبل " + sec + " ث";
  const m = Math.round(sec / 60);
  if (m < 60) return "قبل " + m + " د";
  const h = Math.round(m / 60);
  return "قبل " + h + " س";
}

function buildPeople(settings, deputies, teachers, students, staffMe) {
  const rows = [];
  rows.push({
    uid: "staff:admin",
    kind: "admin",
    id: "admin",
    name: "المشرف العام",
    login: String(settings.adminUsername || "").trim(),
    self: staffMe && staffMe.role === "admin",
  });
  (deputies || []).forEach((d) => {
    if (!d || !d.id) return;
    rows.push({
      uid: "staff:" + d.id,
      kind: "deputy",
      id: d.id,
      name: d.name || "نائب المشرف",
      login: d.username || d.email || "",
      self: staffMe && staffMe.role === "deputy" && staffMe.id === d.id,
    });
  });
  (teachers || []).forEach((t) => {
    if (!t || !t.id) return;
    rows.push({
      uid: sessionUserId({ role: "teacher", id: t.id, email: t.email, name: t.name }),
      kind: "teacher",
      id: t.id,
      name: t.name || "معلّم",
      login: t.email || t.phone || "",
      self: false,
    });
  });
  (students || []).forEach((s) => {
    if (!s || !s.id) return;
    rows.push({
      uid: sessionUserId({ role: "student", id: s.id, email: s.email, name: s.name }),
      kind: "student",
      id: s.id,
      name: s.name || "طالب",
      login: s.email || s.phone || "",
      self: false,
    });
  });
  return rows;
}

export default function LiveSessionsPanel({ students = [], supervisors = [], staffMe, toast }) {
  const [deputies, setDeputies] = useState(() => Store.getDeputies());
  const [sessions, setSessions] = useState({});
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState("");
  const settings = Store.getSettings();

  async function reload() {
    try {
      setDeputies(Store.getDeputies());
      const map = await fetchLiveSessionMap();
      setSessions(map || {});
    } catch (_) {
      setSessions({});
    }
  }

  useEffect(() => {
    let alive = true;
    loadDeputies().then(() => { if (alive) setDeputies(Store.getDeputies()); });
    reload();
    const t = setInterval(() => { if (alive) reload(); }, 10000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const people = useMemo(
    () => buildPeople(settings, deputies, supervisors, students, staffMe),
    [settings, deputies, supervisors, students, staffMe]
  );

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return people.filter((p) => {
      if (filter === "online" || filter === "offline") {
        const on = p.self || isLiveSessionOnline(sessions[p.uid]);
        if (filter === "online" && !on) return false;
        if (filter === "offline" && on) return false;
      } else if (filter !== "all" && p.kind !== filter) return false;
      if (!needle) return true;
      return [p.name, p.login, KIND[p.kind]].join(" ").toLowerCase().includes(needle);
    }).map((p) => {
      const sess = sessions[p.uid];
      const online = p.self || isLiveSessionOnline(sess);
      return { ...p, sess, online };
    });
  }, [people, sessions, filter, q]);

  const onlineCount = people.filter((p) => p.self || isLiveSessionOnline(sessions[p.uid])).length;

  async function kickOne(row) {
    if (!row || !row.uid) return;
    if (row.self) {
      if (!confirm("إخراج جلستك الحالية؟ ستُطلب منك إعادة تسجيل الدخول.")) return;
    } else if (!confirm("إخراج «" + row.name + "» من الحساب الآن؟")) return;
    setBusyId(row.uid);
    try {
      await kickLiveSession(row.uid, staffMe?.name || "المشرف");
      toast?.("تم إخراج «" + row.name + "»");
      await reload();
    } catch (e) {
      toast?.((e && e.message) ? String(e.message) : "تعذّر الإخراج");
    } finally {
      setBusyId("");
    }
  }

  async function kickAllOnline() {
    const list = people.filter((p) => !p.self && isLiveSessionOnline(sessions[p.uid]));
    if (!list.length) { toast?.("لا توجد جلسات شغّالة لإخراجها"); return; }
    if (!confirm("إخراج كل الحسابات الشغّالة (" + list.length + ") ما عدا جلستك؟")) return;
    setBusyId("all");
    try {
      for (const row of list) {
        await kickLiveSession(row.uid, staffMe?.name || "المشرف");
      }
      toast?.("تم إخراج " + list.length + " جلسة");
      await reload();
    } catch (e) {
      toast?.((e && e.message) ? String(e.message) : "تعذّر الإخراج الجماعي");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="admin-panel active" style={{ marginBottom: 18 }}>
      <div className="admin-card">
        <h2>جلسات الدخول — المتصلون الآن</h2>
        <p className="muted">
          الحساب الشغّال يبقى شغالًا، وأي محاولة دخول ثانية تُرفض. من هنا ترى من هو online أو offline وتُخرج الجلسة (Kick out) ليتمكن المستخدم من الدخول مجددًا.
          تُحدَّث الحالة كل بضع ثوانٍ، ويبقى الحساب Online طالما الصفحة مفتوحة.
        </p>
        <div className="acct-toolbar__row" style={{ marginTop: 12 }}>
          <span className="status-pill status-done">شغّال الآن: {onlineCount}</span>
          <span className="muted">الإجمالي: {people.length}</span>
        </div>
      </div>

      <div className="admin-card acct-toolbar">
        <div className="acct-filters">
          {[
            ["all", "الكل"],
            ["online", "Online"],
            ["offline", "Offline"],
            ["admin", "المشرف"],
            ["deputy", "النواب"],
            ["teacher", "المعلّمون"],
            ["student", "الطلاب"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={"role-tab" + (filter === id ? " active" : "")}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="acct-toolbar__row">
          <input
            type="search"
            className="sup-select"
            style={{ minWidth: 220, flex: 1 }}
            placeholder="بحث بالاسم أو الدخول…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={reload}>تحديث</button>
          <button type="button" className="btn btn--danger btn--sm" onClick={kickAllOnline} disabled={busyId === "all"}>
            إخراج الكل الشغّال
          </button>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table admin-table--requests">
          <thead>
            <tr>
              <th>الحالة</th>
              <th>النوع</th>
              <th>الاسم</th>
              <th>اسم الدخول</th>
              <th>آخر نشاط</th>
              <th>إخراج</th>
            </tr>
          </thead>
          <tbody>
            {!rows.length && (
              <tr><td colSpan={6} className="schedule__empty">لا توجد حسابات مطابقة.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.uid} className={r.online ? "is-selected" : ""}>
                <td>
                  <span className={"sess-dot " + (r.online ? "sess-dot--on" : "sess-dot--off")}>
                    {r.online ? "Online" : "Offline"}
                  </span>
                  {r.self ? <span className="muted"> · أنت</span> : null}
                </td>
                <td><span className={"acct-kind acct-kind--" + r.kind}>{KIND[r.kind]}</span></td>
                <td><strong className="admin-td--name">{r.name}</strong></td>
                <td className="admin-td--email" dir="ltr">{r.login || "—"}</td>
                <td className="admin-td--nowrap">{fmtAgo((r.sess && r.sess.at) || (r.self ? Date.now() : 0))}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    disabled={!r.online || busyId === r.uid}
                    onClick={() => kickOne(r)}
                  >
                    {busyId === r.uid ? "…" : "Kick out"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
