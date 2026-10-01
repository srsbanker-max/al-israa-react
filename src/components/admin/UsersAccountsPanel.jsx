import { useEffect, useMemo, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, persistSettings, apiPatch } from "../../lib/persist.js";
import { loadDeputies } from "../../lib/data.js";
import { isPrimaryAdmin } from "../../lib/permissions.js";
import { validatePassword, hasPassword, MIN_PASSWORD_LEN } from "../../lib/passwords.js";
import { checkContactConflictMessage } from "../../lib/uniqueContacts.js";
import { PROGRAM_NAMES } from "../../lib/programs.js";
import {
  isAccountActive,
  accountActiveLabel,
  normalizeStudentStatus,
  studentStatusLabel,
  studentStatusClass,
  normalizeTeacherStatus,
} from "../../lib/accountStatus.js";
import ExportBar from "../ExportBar.jsx";
import ViewFileBtn, { EditFileBtn } from "../ViewFileBtn.jsx";

const FILTERS = [
  { id: "all", ar: "الكل" },
  { id: "admin", ar: "المشرف العام" },
  { id: "deputy", ar: "النواب" },
  { id: "teacher", ar: "المعلّمون" },
  { id: "student", ar: "الطلاب" },
];

const KIND_META = {
  admin: { ar: "مشرف عام", order: 0 },
  deputy: { ar: "نائب مشرف", order: 1 },
  teacher: { ar: "معلّم", order: 2 },
  student: { ar: "طالب", order: 3 },
};

const GENDER = { male: "ذكر", female: "أنثى" };

function genderLabel(g) {
  return GENDER[g] || "—";
}

function teacherStatusLabel(row) {
  const st = normalizeTeacherStatus(row && (row.status || row.teacherStatus));
  if (st === "pending") return "بانتظار الموافقة";
  if (st === "rejected") return "مرفوض";
  return isAccountActive(row) ? "معتمد" : "مجمّد";
}

function teacherStatusClass(row) {
  const st = normalizeTeacherStatus(row && (row.status || row.teacherStatus));
  if (st === "pending") return "status-new";
  if (st === "rejected") return "status-late";
  return isAccountActive(row) ? "status-done" : "status-late";
}

function buildRows(settings, deputies, teachers, students) {
  const rows = [];
  rows.push({
    key: "admin",
    kind: "admin",
    id: "admin",
    name: "المشرف العام",
    login: String(settings.adminUsername || "").trim(),
    hasPassword: settings.adminPasswordSet !== false,
    phone: "",
    email: "",
    username: String(settings.adminUsername || "").trim(),
    gender: "",
    extra: "دخول لوحة الإدارة",
    status: "مفعّل",
    statusClass: "status-done",
    active: true,
  });
  (deputies || []).forEach((d) => {
    if (!d || !d.id) return;
    rows.push({
      key: "deputy:" + d.id,
      kind: "deputy",
      id: d.id,
      name: d.name || "نائب المشرف",
      login: String(d.username || d.email || "").trim(),
      username: d.username || "",
      hasPassword: hasPassword(d),
      phone: d.phone || "",
      email: d.email || "",
      gender: d.gender || "",
      extra: d.title || "نائب المشرف العام",
      title: d.title || "نائب المشرف العام",
      status: d.active === false ? "مجمّد" : "مفعّل",
      statusClass: d.active === false ? "status-late" : "status-done",
      active: d.active !== false,
    });
  });
  (teachers || []).forEach((t) => {
    if (!t || !t.id) return;
    rows.push({
      key: "teacher:" + t.id,
      kind: "teacher",
      id: t.id,
      name: t.name || "معلّم",
      login: String(t.email || "").trim(),
      hasPassword: hasPassword(t),
      phone: t.phone || "",
      email: t.email || "",
      gender: t.gender || "",
      extra: t.role || t.specialty || t.program || "—",
      status: teacherStatusLabel(t),
      statusClass: teacherStatusClass(t),
      active: isAccountActive(t),
    });
  });
  (students || []).forEach((s) => {
    if (!s || !s.id) return;
    const st = normalizeStudentStatus(s.status);
    rows.push({
      key: "student:" + s.id,
      kind: "student",
      id: s.id,
      name: s.name || "طالب",
      login: String(s.email || "").trim(),
      hasPassword: hasPassword(s),
      phone: s.phone || "",
      email: s.email || "",
      gender: s.gender || "",
      extra: [s.program, s.supervisor].filter(Boolean).join(" · ") || "—",
      program: s.program || "",
      supervisor: s.supervisor || "",
      status: st === "approved"
        ? (isAccountActive(s) ? studentStatusLabel(s) : accountActiveLabel(s))
        : studentStatusLabel(s),
      statusClass: st === "approved" && !isAccountActive(s) ? "status-late" : studentStatusClass(s),
      active: isAccountActive(s),
    });
  });
  return rows.sort((a, b) => {
    const oa = KIND_META[a.kind]?.order ?? 9;
    const ob = KIND_META[b.kind]?.order ?? 9;
    if (oa !== ob) return oa - ob;
    return String(a.name || "").localeCompare(String(b.name || ""), "ar");
  });
}

function emptyForm(row) {
  return {
    name: row.name || "",
    login: row.login || "",
    username: row.username || "",
    email: row.email || "",
    password: "",
    phone: row.phone || "",
    gender: row.gender === "female" ? "female" : row.gender === "male" ? "male" : "",
    extra: row.extra || "",
    title: row.title || "",
    program: row.program || "",
    active: row.active !== false,
  };
}

export default function UsersAccountsPanel({
  students = [],
  supervisors = [],
  toast,
  go,
  staffMe,
  canChangePassword = true,
  reloadStudents,
  reloadSupervisors,
}) {
  const isAdmin = isPrimaryAdmin(staffMe);
  const [deputies, setDeputies] = useState(() => Store.getDeputies());
  const [settingsTick, setSettingsTick] = useState(0);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [showPass, setShowPass] = useState(true);
  const [editKey, setEditKey] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const settings = useMemo(() => Store.getSettings(), [settingsTick]);

  function reloadDeputies() {
    setDeputies(Store.getDeputies());
  }

  useEffect(() => {
    let alive = true;
    loadDeputies().then(() => {
      if (alive) reloadDeputies();
    });
    return () => { alive = false; };
  }, []);

  const rows = useMemo(
    () => buildRows(settings, deputies, supervisors, students),
    [settings, deputies, supervisors, students]
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && r.kind !== filter) return false;
      if (!needle) return true;
      const blob = [r.name, r.login, r.email, r.username, r.phone, r.extra, r.status, KIND_META[r.kind]?.ar]
        .join(" ")
        .toLowerCase();
      return blob.includes(needle);
    });
  }, [rows, filter, q]);

  const editing = visible.find((r) => r.key === editKey) || rows.find((r) => r.key === editKey) || null;

  function canEdit(row) {
    if (!row) return false;
    if (row.kind === "admin") return isAdmin;
    if (row.kind === "deputy") return isAdmin || staffMe?.id === row.id;
    return true;
  }

  function canOpenFile(row) {
    if (!row) return false;
    if (row.kind === "student" || row.kind === "teacher") return true;
    if (row.kind === "deputy") return isAdmin || staffMe?.id === row.id;
    return row.kind === "admin";
  }

  function startEdit(row) {
    if (!canEdit(row)) {
      toast?.(row.kind === "admin"
        ? "تعديل حساب المشرف العام للمشرف نفسه فقط"
        : "تعديل ملف النائب للمشرف العام فقط");
      return;
    }
    setEditKey(row.key);
    setForm(emptyForm(row));
    window.setTimeout(() => {
      try { document.getElementById("acct-edit")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) { /* ignore */ }
    }, 40);
  }

  function openFile(row) {
    if (!row) return;
    if (row.kind === "student") { go?.("students", row.id); return; }
    if (row.kind === "teacher") {
      const pending = String(row.status || "").includes("انتظار");
      if (pending) go?.("teacherApprovals");
      else go?.("supervisors", row.id);
      return;
    }
    if (row.kind === "deputy") {
      if (isAdmin) go?.("deputies", row.id);
      else if (staffMe?.id === row.id) go?.("myfile");
      else toast?.("ملف النائب يُفتح من المشرف العام");
      return;
    }
    startEdit(row);
  }

  function cancelEdit() {
    setEditKey("");
    setForm(null);
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editing || !form) return;
    if (!canEdit(editing)) return;
    const name = String(form.name || "").trim();
    const email = String(form.email || "").trim();
    const username = String(form.username || form.login || "").trim();
    const login = String(form.login || "").trim();
    const phone = String(form.phone || "").trim();
    const password = String(form.password || "");
    if (!name && editing.kind !== "admin") { toast?.("الاسم مطلوب"); return; }

    const minLen = editing.kind === "deputy" ? 4 : MIN_PASSWORD_LEN;
    if (canChangePassword && password) {
      if (password.length < minLen) {
        toast?.(`كلمة المرور ${minLen} أحرف على الأقل`);
        return;
      }
    } else if (editing.kind !== "admin" && canChangePassword && !password && !editing.hasPassword) {
      toast?.("أدخل كلمة المرور");
      return;
    }

    setSaving(true);
    try {
      if (editing.kind === "admin") {
        const user = login || username;
        if (!user) { toast?.("اسم المستخدم مطلوب"); return; }
        if (password) {
          const pwdErr = validatePassword(password);
          if (pwdErr) { toast?.(pwdErr); return; }
        }
        persistSettings(password ? { adminUsername: user, adminPasswordNew: password } : { adminUsername: user });
        setSettingsTick((n) => n + 1);
        toast?.("تم حفظ بيانات دخول المشرف العام");
        cancelEdit();
        return;
      }

      if (editing.kind !== "admin") {
        const conflict = await checkContactConflictMessage(email, phone, { excludeId: editing.id });
        if (conflict) { toast?.(conflict); return; }
      }

      if (editing.kind === "deputy") {
        if (!email) { toast?.("البريد مطلوب لدخول النائب"); return; }
        const patch = {
          name,
          email,
          username: username.toLowerCase(),
          phone,
          gender: form.gender === "female" ? "female" : "male",
          title: String(form.title || "").trim() || "نائب المشرف العام",
          active: form.active !== false,
          updatedAt: new Date().toISOString(),
        };
        if (canChangePassword && password) patch.password = password;
        persistLocal(
          () => Store.updateDeputy(editing.id, patch),
          () => apiPatch("deputies", editing.id, patch)
        );
        reloadDeputies();
        toast?.("تم حفظ ملف النائب");
      } else if (editing.kind === "teacher") {
        if (!email) { toast?.("البريد مطلوب لدخول المعلّم"); return; }
        const patch = {
          name,
          email,
          phone,
          gender: form.gender === "female" ? "female" : "male",
          active: form.active !== false,
        };
        if (canChangePassword && password) patch.password = password;
        persistLocal(
          () => Store.updateSupervisor(editing.id, patch),
          () => apiPatch("supervisors", editing.id, patch)
        );
        await reloadSupervisors?.();
        toast?.("تم حفظ ملف المعلّم");
      } else if (editing.kind === "student") {
        if (!email) { toast?.("البريد مطلوب لدخول الطالب"); return; }
        const patch = {
          name,
          email,
          phone,
          gender: form.gender === "female" ? "female" : "male",
          program: String(form.program || "").trim(),
          active: form.active !== false,
        };
        if (canChangePassword && password) patch.password = password;
        persistLocal(
          () => Store.updateRegistration(editing.id, patch),
          () => apiPatch("registrations", editing.id, patch)
        );
        await reloadStudents?.();
        toast?.("تم حفظ ملف الطالب");
      }
      cancelEdit();
    } catch (err) {
      toast?.((err && err.message) ? String(err.message) : "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  function copyText(text, label) {
    const v = String(text || "");
    if (!v) { toast?.("لا توجد قيمة للنسخ"); return; }
    const done = () => toast?.("تم نسخ " + (label || "البيان"));
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(v).then(done).catch(() => toast?.("تعذّر النسخ"));
    } else {
      toast?.("تعذّر النسخ");
    }
  }

  const counts = useMemo(() => ({
    all: rows.length,
    admin: rows.filter((r) => r.kind === "admin").length,
    deputy: rows.filter((r) => r.kind === "deputy").length,
    teacher: rows.filter((r) => r.kind === "teacher").length,
    student: rows.filter((r) => r.kind === "student").length,
  }), [rows]);

  const exportRows = visible.map((r) => [
    KIND_META[r.kind]?.ar || r.kind,
    r.name,
    r.login || "—",
    r.hasPassword ? "محفوظة" : "—",
    r.phone || "—",
    genderLabel(r.gender),
    r.status,
    r.extra || "—",
  ]);

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>دليل الحسابات وكلمات المرور</h2>
        <p className="muted">
          صفحة شاملة للمشرف العام ونائبه: كل المستخدمين في جدول واحد، مع اسم الدخول وحالة كلمة المرور.
          كلمات المرور محفوظة على الخادم ولا تُعرض حفاظًا على أمان الحسابات؛ لتغييرها اضغط القلم واكتب كلمة جديدة.
        </p>
      </div>

      <div className="admin-card acct-toolbar">
        <div className="acct-filters" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={"role-tab" + (filter === f.id ? " active" : "")}
              onClick={() => setFilter(f.id)}
            >
              {f.ar} <span className="muted">({counts[f.id] || 0})</span>
            </button>
          ))}
        </div>
        <div className="acct-toolbar__row">
          <input
            type="search"
            className="sup-select"
            style={{ minWidth: 220, flex: 1 }}
            placeholder="بحث بالاسم أو البريد أو الهاتف…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {editing && form && (
        <div className="admin-card" id="acct-edit">
          <h3>تعديل ملف — {KIND_META[editing.kind]?.ar} · {editing.name}</h3>
          <form className="admin-form" onSubmit={saveEdit}>
            {editing.kind !== "admin" && (
              <div className="field">
                <label>الاسم</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
            )}
            {editing.kind === "admin" && (
              <div className="field">
                <label>اسم المستخدم</label>
                <input value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} required autoComplete="username" dir="ltr" />
              </div>
            )}
            {editing.kind === "deputy" && (
              <>
                <div className="field">
                  <label>اسم المستخدم</label>
                  <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} dir="ltr" />
                </div>
                <div className="field">
                  <label>المسمّى</label>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
              </>
            )}
            {editing.kind !== "admin" && (
              <div className="field">
                <label>البريد الإلكتروني (اسم الدخول)</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required dir="ltr" />
              </div>
            )}
            <div className="field">
              <label>كلمة مرور جديدة</label>
              <input
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editing.hasPassword ? "اتركه فارغًا للإبقاء على الحالية" : "أدخل كلمة مرور للحساب"}
                autoComplete="new-password"
                dir="ltr"
              />
              <label className="consent" style={{ marginTop: 6 }}>
                <input type="checkbox" checked={showPass} onChange={(e) => setShowPass(e.target.checked)} />
                <span>إظهار ما أكتبه</span>
              </label>
            </div>
            {editing.kind !== "admin" && (
              <>
                <div className="field">
                  <label>الهاتف</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" />
                </div>
                <div className="field">
                  <label>الجنس</label>
                  <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="">—</option>
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
              </>
            )}
            {editing.kind === "student" && (
              <div className="field">
                <label>البرنامج</label>
                <select value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}>
                  <option value="">—</option>
                  {PROGRAM_NAMES.map((p) => <option key={p} value={p}>{p}</option>)}
                  {form.program && !PROGRAM_NAMES.includes(form.program) && (
                    <option value={form.program}>{form.program}</option>
                  )}
                </select>
              </div>
            )}
            {editing.kind !== "admin" && (
              <label className="consent field--full">
                <input type="checkbox" checked={form.active !== false} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                <span>الحساب مفعّل</span>
              </label>
            )}
            <div className="field field--full" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit" className="btn btn--gold" disabled={saving}>{saving ? "جاري الحفظ…" : "حفظ التعديل"}</button>
              <button type="button" className="btn btn--ghost" onClick={cancelEdit}>إلغاء</button>
              {canOpenFile(editing) && editing.kind !== "admin" && (
                <button type="button" className="btn btn--gold-outline" onClick={() => openFile(editing)}>فتح الملف الكامل</button>
              )}
            </div>
          </form>
        </div>
      )}

      <ExportBar
        title="دليل الحسابات"
        filename="دليل-الحسابات"
        headers={["النوع", "الاسم", "اسم الدخول", "كلمة المرور", "الهاتف", "الجنس", "الحالة", "بيان"]}
        rows={exportRows}
        stats={[
          { label: "الإجمالي", value: visible.length },
          { label: "طلاب", value: visible.filter((r) => r.kind === "student").length },
          { label: "معلّمون", value: visible.filter((r) => r.kind === "teacher").length },
        ]}
        toast={toast}
      />

      <div className="admin-table-wrap">
        <table className="admin-table admin-table--requests">
          <thead>
            <tr>
              <th>النوع</th>
              <th>الاسم</th>
              <th>اسم الدخول</th>
              <th>كلمة المرور</th>
              <th>الهاتف</th>
              <th>الجنس</th>
              <th>الحالة</th>
              <th>بيان</th>
              <th>تعديل</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr><td colSpan={9} className="schedule__empty">لا توجد حسابات مطابقة.</td></tr>
            )}
            {visible.map((r) => (
              <tr
                key={r.key}
                className={editKey === r.key ? "is-selected" : ""}
                onClick={() => startEdit(r)}
                style={{ cursor: canEdit(r) ? "pointer" : "default" }}
              >
                <td><span className={"acct-kind acct-kind--" + r.kind}>{KIND_META[r.kind]?.ar}</span></td>
                <td>
                  <strong className="admin-td--name">{r.name}</strong>
                </td>
                <td className="admin-td--email" dir="ltr">
                  {r.login || "—"}
                  {r.login ? (
                    <button type="button" className="acct-copy" title="نسخ اسم الدخول" onClick={(e) => { e.stopPropagation(); copyText(r.login, "اسم الدخول"); }}>⧉</button>
                  ) : null}
                </td>
                <td className="admin-td--nowrap">
                  <span className="acct-pass">{r.hasPassword ? "محفوظة ✓" : "غير محددة"}</span>
                </td>
                <td className="admin-td--phone" dir="ltr">{r.phone || "—"}</td>
                <td>{genderLabel(r.gender)}</td>
                <td><span className={"status-pill " + (r.statusClass || "")}>{r.status}</span></td>
                <td className="admin-td--notes">{r.extra || "—"}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <span className="name-with-view">
                    <EditFileBtn
                      title={canEdit(r) ? `تعديل ${r.name}` : "لا يمكن التعديل من هنا"}
                      onClick={() => startEdit(r)}
                      open={editKey === r.key}
                      disabled={!canEdit(r)}
                    />
                    {canOpenFile(r) && r.kind !== "admin" && (
                      <ViewFileBtn title={`فتح ملف ${r.name}`} onClick={() => openFile(r)} />
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
