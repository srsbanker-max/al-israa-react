import { useEffect, useMemo, useRef, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";
import { loadDeputies } from "../../lib/data.js";
import { personTargetValue, userHasCustomOverrides, can } from "../../lib/permissions.js";
import { emailsEqual } from "../../lib/contactNormalize.js";
import { checkContactConflictMessage } from "../../lib/uniqueContacts.js";
import ExportBar from "../ExportBar.jsx";
import { buildDeputiesReport } from "../../lib/reports.js";
import DeputyFileCard from "./DeputyFileCard.jsx";
import ViewFileBtn, { NameWithView } from "../ViewFileBtn.jsx";

const TITLES = [
  "نائب المشرف العام",
  "نائب المدير",
  "مساعد المشرف العام",
  "مسؤول التشغيل",
  "مسؤول الشؤون الأكاديمية",
];

const emptyForm = () => ({
  name: "",
  title: "نائب المشرف العام",
  gender: "male",
  email: "",
  username: "",
  phone: "",
  city: "",
  country: "",
  password: "",
  notes: "",
  responsibilities: "",
  active: true,
});

function formFromDeputy(d) {
  return {
    name: d.name || "",
    title: d.title || "نائب المشرف العام",
    gender: d.gender === "female" ? "female" : "male",
    email: d.email || "",
    username: d.username || "",
    phone: d.phone || "",
    city: d.city || "",
    country: d.country || "",
    password: "",
    notes: d.notes || "",
    responsibilities: d.responsibilities || "",
    active: d.active !== false,
  };
}

export default function DeputiesPanel({ toast, go, focusId = "" }) {
  const [list, setList] = useState(() => Store.getDeputies());
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selId, setSelId] = useState("");
  const [avV, setAvV] = useState(0);
  const scrolledFor = useRef("");

  const editing = useMemo(
    () => (editId ? list.find((d) => d.id === editId) || null : null),
    [editId, list]
  );
  const selected = useMemo(
    () => (selId ? list.find((d) => d.id === selId) || null : null),
    [selId, list]
  );

  function reload() {
    setList(Store.getDeputies());
  }

  useEffect(() => {
    let alive = true;
    loadDeputies().then(() => {
      if (alive) reload();
    });
    return () => { alive = false; };
  }, []);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openCreate() {
    setEditId(null);
    setSelId("");
    setForm(emptyForm());
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startFile(d) {
    setSelId(d.id);
    setEditId(d.id);
    setForm(formFromDeputy(d));
    setShowForm(false);
    setTimeout(() => {
      try { document.getElementById("deputy-file")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) { /* ignore */ }
    }, 40);
  }

  useEffect(() => {
    if (!focusId) return;
    const hit = list.find((d) => d.id === focusId);
    if (!hit) return;
    if (scrolledFor.current === focusId) {
      setSelId(focusId);
      return;
    }
    scrolledFor.current = focusId;
    startFile(hit);
  }, [focusId, list]);

  function startEdit(d) {
    startFile(d);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditId(null);
    setForm(emptyForm());
    setShowForm(false);
  }

  function onAvatar(id, e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast?.("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(id, reader.result); setAvV((v) => v + 1); toast?.("تم حفظ الصورة"); };
    reader.readAsDataURL(file);
  }

  async function save(e) {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const username = form.username.trim().toLowerCase();
    const phone = form.phone.trim();
    const password = form.password;
    const title = form.title.trim() || "نائب المشرف العام";

    if (!name) { toast?.("أدخل اسم نائب المشرف"); return; }
    if (!email) { toast?.("أدخل بريدًا إلكترونيًا لتسجيل الدخول"); return; }
    if (!editId && !password) { toast?.("أدخل كلمة مرور لحساب النائب"); return; }
    if (password && password.length < 4) { toast?.("كلمة المرور قصيرة جدًا (4 أحرف على الأقل)"); return; }

    const others = Store.getDeputies().filter((d) => d.id !== editId);
    if (username && others.some((d) => String(d.username || "").toLowerCase() === username)) {
      toast?.("اسم المستخدم مستخدم لنائب آخر");
      return;
    }

    const conflict = await checkContactConflictMessage(email, phone, { excludeId: editId || "" });
    if (conflict) { toast?.(conflict); return; }

    const profile = {
      name,
      title,
      gender: form.gender === "female" ? "female" : "male",
      email,
      username,
      phone,
      city: form.city.trim(),
      country: form.country.trim(),
      notes: form.notes.trim(),
      responsibilities: form.responsibilities.trim(),
      active: !!form.active,
      role: "deputy",
      updatedAt: new Date().toISOString(),
    };

    if (editId) {
      if (password) profile.password = password;
      Store.updateDeputy(editId, profile);
      try {
        await apiPatch("deputies", editId, profile);
        toast?.("تم حفظ ملف نائب المشرف");
      } catch (e) {
        toast?.((e && e.message) ? String(e.message) : "تعذّر حفظ الملف على الخادم");
      }
      setSelId(editId);
    } else {
      const entry = {
        id: "dep_" + Date.now(),
        ...profile,
        password,
        createdAt: new Date().toISOString(),
      };
      Store.addDeputy(entry);
      try {
        await apiAdd("deputies", entry);
        toast?.("تم إنشاء ملف نائب المشرف العام");
      } catch (e) {
        toast?.((e && e.message) ? String(e.message) : "تعذّر إنشاء الملف على الخادم");
      }
      setSelId(entry.id);
    }
    cancelEdit();
    await loadDeputies();
    reload();
  }

  function remove(id, name) {
    if (!confirm(`حذف ملف النائب «${name}»؟ لن يتمكن من دخول لوحة الإدارة.`)) return;
    persistLocal(
      () => Store.removeDeputy(id),
      () => apiRemove("deputies", id)
    );
    if (editId === id) cancelEdit();
    if (selId === id) setSelId("");
    reload();
    toast?.("تم حذف ملف النائب");
  }

  function toggleActive(d) {
    const next = d.active === false;
    persistLocal(
      () => Store.updateDeputy(d.id, { active: next, updatedAt: new Date().toISOString() }),
      () => apiPatch("deputies", d.id, { active: next, updatedAt: new Date().toISOString() })
    );
    reload();
    toast?.(next ? "تم تفعيل الحساب" : "تم إيقاف الحساب");
  }

  function openPermissions(d) {
    if (typeof go === "function") go("permissions");
    try {
      sessionStorage.setItem("israa_perm_focus", personTargetValue("deputy", d));
    } catch (_) { /* ignore */ }
    toast?.(`عدّل صلاحيات «${d.name}» من لوحة الصلاحيات`);
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>ملف نائب المشرف العام</h2>
            <p className="muted">
              قائمة مختصرة ثم ملف كامل: الهوية، الدخول، التواصل، والمسؤوليات. المشرف العام وحده ينشئ الملفات ويعدّلها.
            </p>
          </div>
          <button type="button" className="btn btn--gold btn--sm" onClick={openCreate}>
            + تعريف نائب جديد
          </button>
        </div>
      </div>

      {showForm && (
        <div className="admin-card">
          <h2>{editId ? `تعديل ملف: ${editing?.name || ""}` : "تعريف ملف نائب مشرف"}</h2>
          <form className="admin-form" onSubmit={save}>
            <div className="field field--full">
              <h3 style={{ margin: "0 0 4px", fontSize: "1rem" }}>1) الهوية والتعريف</h3>
              <p className="muted" style={{ margin: 0, fontSize: ".82rem" }}>الاسم والمسمّى الوظيفي الظاهران في لوحة الإدارة.</p>
            </div>
            <div className="field">
              <label htmlFor="depName">الاسم الكامل</label>
              <input id="depName" value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="مثال: أحمد بن محمد" required />
            </div>
            <div className="field">
              <label htmlFor="depTitle">المسمّى / الصفة</label>
              <select id="depTitle" value={form.title} onChange={(e) => setField("title", e.target.value)}>
                {TITLES.map((t) => <option key={t} value={t}>{t}</option>)}
                {form.title && !TITLES.includes(form.title) && <option value={form.title}>{form.title}</option>}
              </select>
            </div>
            <div className="field">
              <label htmlFor="depGender">الجنس</label>
              <select id="depGender" value={form.gender} onChange={(e) => setField("gender", e.target.value)}>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </div>

            <div className="field field--full" style={{ marginTop: 8 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: "1rem" }}>2) إعداد الدخول</h3>
              <p className="muted" style={{ margin: 0, fontSize: ".82rem" }}>البريد أو اسم المستخدم + كلمة المرور لدخول لوحة الإدارة.</p>
            </div>
            <div className="field">
              <label htmlFor="depEmail">البريد الإلكتروني</label>
              <input id="depEmail" type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} placeholder="deputy@mail.com" required />
            </div>
            <div className="field">
              <label htmlFor="depUser">اسم مستخدم بديل (اختياري)</label>
              <input id="depUser" value={form.username} onChange={(e) => setField("username", e.target.value)} placeholder="مثال: naeb1" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="depPass">{editId ? "كلمة مرور جديدة (فارغة = بدون تغيير)" : "كلمة المرور"}</label>
              <input id="depPass" type="password" value={form.password} onChange={(e) => setField("password", e.target.value)} placeholder={editId ? "••••••••" : "كلمة مرور الدخول"} autoComplete="new-password" />
            </div>

            <div className="field field--full" style={{ marginTop: 8 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: "1rem" }}>3) التواصل</h3>
            </div>
            <div className="field">
              <label htmlFor="depPhone">الهاتف</label>
              <input id="depPhone" type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+966 5x xxx xxxx" />
            </div>
            <div className="field">
              <label htmlFor="depCity">المدينة</label>
              <input id="depCity" value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="مثال: الرياض" />
            </div>
            <div className="field">
              <label htmlFor="depCountry">الدولة</label>
              <input id="depCountry" value={form.country} onChange={(e) => setField("country", e.target.value)} placeholder="مثال: السعودية" />
            </div>

            <div className="field field--full" style={{ marginTop: 8 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: "1rem" }}>4) المسؤوليات والملاحظات</h3>
            </div>
            <div className="field field--full">
              <label htmlFor="depResp">نطاق المسؤوليات</label>
              <textarea
                id="depResp"
                rows={3}
                value={form.responsibilities}
                onChange={(e) => setField("responsibilities", e.target.value)}
                placeholder="مثال: متابعة المعلّمين والطلاب، مراجعة الجدول، اعتماد الطلبات…"
              />
            </div>
            <div className="field field--full">
              <label htmlFor="depNotes">ملاحظات إدارية</label>
              <textarea
                id="depNotes"
                rows={2}
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                placeholder="ملاحظات داخلية للمشرف العام فقط"
              />
            </div>

            <div className="field" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label className="consent" style={{ margin: 0 }}>
                <input type="checkbox" checked={!!form.active} onChange={(e) => setField("active", e.target.checked)} />
                <span>الحساب نشط ويستطيع دخول لوحة الإدارة</span>
              </label>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ ملف النائب" : "إنشاء الملف"}</button>
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={cancelEdit}>إلغاء</button>
              {editId && editing && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => openPermissions(editing)}>
                  ضبط صلاحياته
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>قائمة النواب ({list.length})</h2>
            <p className="muted">اختر نائبًا لفتح ملفه الكامل: الهوية، الدخول، التواصل، والمسؤوليات.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
            {(() => {
              const report = buildDeputiesReport(list);
              return (
                <ExportBar
                  title="تقرير نواب المشرف"
                  filename={report.filename}
                  headers={report.headers}
                  rows={report.rows}
                  stats={report.stats}
                  toast={toast}
                />
              );
            })()}
            <div className="field" style={{ minWidth: 240, margin: 0 }}>
              <label htmlFor="depSel">النائب</label>
              <select
                id="depSel"
                value={selId}
                onChange={(e) => {
                  const id = e.target.value;
                  const hit = list.find((d) => d.id === id);
                  if (hit) startFile(hit);
                  else setSelId("");
                }}
              >
                <option value="">— اختر نائبًا —</option>
                {list.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}{d.title ? ` — ${d.title}` : ""}
                    {d.active === false ? " (موقوف)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {!list.length ? (
          <p className="muted">لا يوجد نواب بعد. اضغط «تعريف نائب جديد» لإنشاء أول ملف.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--teachers" data-rev={avV}>
              <thead>
                <tr>
                  <th>الصورة</th>
                  <th>الاسم</th>
                  <th>المسمّى</th>
                  <th>الحالة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => {
                  const av = Store.getAvatar(d.id);
                  const open = selId === d.id;
                  const custom = userHasCustomOverrides(d);
                  return (
                    <tr key={d.id} className={open ? "is-selected" : ""}>
                      <td>
                        <div className="avatar-cell">
                          {av ? <img className="avatar-cell__img" src={av} alt={d.name} /> : <span className="avatar-cell__img" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--panel)" }}>{(d.name || "؟").charAt(0)}</span>}
                        </div>
                      </td>
                      <td>
                        <NameWithView
                          name={d.name}
                          title={`عرض ملف ${d.name}`}
                          onView={() => startFile(d)}
                          open={open}
                          extra={custom ? <span className="muted" style={{ fontSize: ".75rem" }}>صلاحيات مخصّصة</span> : null}
                        />
                      </td>
                      <td className="tch-td-clip">{d.title || "نائب المشرف العام"}</td>
                      <td>
                        <span className={"status-pill " + (d.active === false ? "status-new" : "status-done")}>
                          {d.active === false ? "موقوف" : "نشط"}
                        </span>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <ViewFileBtn title={open ? "الملف مفتوح" : `عرض ملف ${d.name}`} onClick={() => startFile(d)} open={open} />
                        {" "}
                        <button className="icon-btn" title="حذف" onClick={() => remove(d.id, d.name)}>✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!selected ? (
        <div className="admin-card"><p className="schedule__empty">لا يوجد نائب محدد. اختر نائبًا من القائمة بالأعلى لعرض ملفه كاملًا.</p></div>
      ) : (
        <>
          <DeputyFileCard deputy={selected} canEditPhoto onAvatar={onAvatar} />
          <div className="admin-card">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEdit(selected)}>تعديل الملف</button>
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => openPermissions(selected)}>الصلاحيات</button>
              <button
                type="button"
                className={"btn btn--sm " + (selected.active === false ? "btn--gold" : "btn--danger")}
                onClick={() => toggleActive(selected)}
              >
                {selected.active === false ? "تفعيل الحساب" : "إيقاف الحساب"}
              </button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(selected.id, selected.name)}>حذف</button>
            </div>
            <p className="muted" style={{ margin: 0 }}>من صفحة <code>/admin</code> يدخل النائب بالبريد أو اسم المستخدم + كلمة المرور. لا يستطيع إنشاء نواب آخرين.</p>
          </div>
        </>
      )}
    </section>
  );
}

export function DeputySelfFile({ staffMe, toast }) {
  const [list, setList] = useState(() => Store.getDeputies());
  const [avV, setAvV] = useState(0);

  useEffect(() => {
    let alive = true;
    loadDeputies().then(() => {
      if (alive) setList(Store.getDeputies());
    });
    return () => { alive = false; };
  }, []);

  const deputy = useMemo(() => {
    const rows = list || [];
    if (!staffMe) return null;
    return rows.find((d) => d.id === staffMe.id)
      || rows.find((d) => emailsEqual(d.email, staffMe.email))
      || null;
  }, [list, staffMe]);

  function onAvatar(id, e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast?.("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      Store.setAvatar(id, reader.result);
      setAvV((v) => v + 1);
      toast?.("تم حفظ صورتك");
    };
    reader.readAsDataURL(file);
  }

  const mayPhoto = can(staffMe, "profile.selfPhoto");

  return (
    <section className="admin-panel active" data-rev={avV}>
      <div className="admin-card">
        <h2>ملفي الشخصي</h2>
        <p className="muted">ملف نائب المشرف العام: الهوية، بيانات الدخول، التواصل، ونطاق المسؤوليات.</p>
      </div>
      {!deputy ? (
        <div className="admin-card">
          <p className="schedule__empty">تعذّر تحميل ملفك. إن استمر ذلك، تواصل مع المشرف العام.</p>
        </div>
      ) : (
        <DeputyFileCard deputy={deputy} canEditPhoto={mayPhoto} onAvatar={onAvatar} headingId="my-deputy-file" />
      )}
    </section>
  );
}
