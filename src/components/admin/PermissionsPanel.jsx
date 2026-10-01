import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PERMISSION_GROUPS,
  ROLE_SUMMARIES,
  getPermissionMatrix,
  savePermissionMatrix,
  resetPermissionMatrix,
  isCellLocked,
  isUserPermissionForbidden,
  buildDefaultMatrix,
  getEffectiveFlags,
  getUserOverridesFor,
  saveUserOverridesForPerson,
  clearUserOverridesForPerson,
  userHasCustomOverrides,
  resetAllUserOverrides,
  personTargetValue,
  parsePermissionTarget,
} from "../../lib/permissions.js";
import { loadApprovedSupervisors, loadRegistrations } from "../../lib/data.js";
import Store from "../../lib/store.js";

function ToggleCell({ ok, locked, customized, onToggle }) {
  if (locked) {
    return (
      <td style={{ textAlign: "center" }}>
        <span
          className={"status-pill " + (ok ? "status-done" : "status-new")}
          title="مقفلة لحماية النظام"
          style={{ minWidth: 72, display: "inline-block", opacity: 0.85 }}
        >
          {ok ? "✓ مثبت" : "— مثبت"}
        </span>
      </td>
    );
  }
  return (
    <td style={{ textAlign: "center" }}>
      <label className="consent" style={{ margin: 0, justifyContent: "center", cursor: "pointer" }} title={ok ? "اضغط للإلغاء" : "اضغط للسماح"}>
        <input type="checkbox" checked={!!ok} onChange={onToggle} />
        <span
          className={"status-pill " + (ok ? "status-done" : "status-new")}
          style={{
            minWidth: 72,
            display: "inline-block",
            outline: customized ? "2px solid var(--gold-300)" : undefined,
            outlineOffset: 2,
          }}
        >
          {ok ? "✓ مسموح" : "— ممنوع"}
        </span>
      </label>
    </td>
  );
}

function norm(s) {
  return String(s || "").trim().toLowerCase();
}

function personMatchesQuery(person, q) {
  if (!q) return true;
  const name = norm(person?.name);
  const email = norm(person?.email);
  const phone = String(person?.phone || "").replace(/\s/g, "");
  const qPhone = q.replace(/\s/g, "");
  return name.includes(q) || email.includes(q) || (qPhone.length > 2 && phone.includes(qPhone));
}

function rankMatch(person, q) {
  const name = norm(person?.name);
  const email = norm(person?.email);
  if (name === q || email === q) return 300;
  if (name.startsWith(q) || email.startsWith(q)) return 200;
  if (name.includes(q) || email.includes(q)) return 100;
  return 50;
}

function buildPeopleIndex(deputies, teachers, students) {
  const byTarget = {};
  const list = [];
  const add = (arr, role, roleAr) => {
    (arr || []).forEach((p) => {
      const value = personTargetValue(role, p);
      if (!value) return;
      const entry = { value, role, roleAr, person: p, label: p.name || p.email || p.id };
      byTarget[value] = entry;
      list.push(entry);
    });
  };
  add(deputies, "deputy", "نائب");
  add(teachers, "teacher", "معلّم");
  add(students, "student", "طالب");
  return { byTarget, list };
}

function searchPeople(indexList, q) {
  const query = norm(q);
  if (!query) return [];
  return indexList
    .filter((e) => personMatchesQuery(e.person, query))
    .map((e) => ({ ...e, score: rankMatch(e.person, query) }))
    .sort((a, b) => b.score - a.score || String(a.label).localeCompare(String(b.label), "ar"))
    .slice(0, 12);
}

export default function PermissionsPanel({ toast }) {
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [deputies, setDeputies] = useState([]);
  const [target, setTarget] = useState("group:teacher");
  const [flags, setFlags] = useState({});
  const [dirty, setDirty] = useState(false);
  const [filter, setFilter] = useState("");
  const [matrixTick, setMatrixTick] = useState(0);

  const parsed = useMemo(() => parsePermissionTarget(target), [target]);
  const peopleIndex = useMemo(
    () => buildPeopleIndex(deputies, teachers, students),
    [deputies, teachers, students]
  );

  // إن جاء المشرف من «ملف النائب → الصلاحيات» افتح ذلك النائب مباشرة
  useEffect(() => {
    try {
      const focus = sessionStorage.getItem("israa_perm_focus");
      if (!focus) return;
      sessionStorage.removeItem("israa_perm_focus");
      if (peopleIndex.byTarget[focus]) setTarget(focus);
    } catch (_) { /* ignore */ }
  }, [peopleIndex.byTarget]);

  const selectedEntry = parsed.kind === "user" ? peopleIndex.byTarget[target] || null : null;
  const selectedPerson = selectedEntry?.person || null;

  const searchHits = useMemo(
    () => searchPeople(peopleIndex.list, filter),
    [peopleIndex.list, filter]
  );

  const loadPeople = useCallback(async () => {
    const [sups, regs] = await Promise.all([loadApprovedSupervisors(), loadRegistrations()]);
    setDeputies(
      (Store.getDeputies() || [])
        .filter((d) => d && (d.name || d.email || d.id))
        .slice()
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"))
    );
    setTeachers(
      (sups || [])
        .filter((s) => s && (s.name || s.email || s.id))
        .slice()
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"))
    );
    setStudents(
      (regs || [])
        .filter((r) => r && (r.name || r.email || r.id) && r.status !== "rejected")
        .slice()
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"))
    );
  }, []);

  const reloadFlags = useCallback((tgt, entry) => {
    const p = parsePermissionTarget(tgt);
    if (p.kind === "user") {
      const person = entry?.person || null;
      setFlags(getEffectiveFlags(p.role, person || p.subjectKey));
    } else {
      setFlags(getEffectiveFlags(p.role, null));
    }
    setDirty(false);
  }, []);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  // إعادة تحميل الأعلام عند تغيّر الهدف أو بعد الحفظ فقط — لا تُمسح التعديلات عند تحديث القائمة
  useEffect(() => {
    const entry = parsePermissionTarget(target).kind === "user" ? peopleIndex.byTarget[target] : null;
    reloadFlags(target, entry);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- peopleIndex يُقرأ عند تغيّر target/matrixTick فقط
  }, [target, matrixTick, reloadFlags]);

  // إذا وصل الشخص لاحقًا بعد تحميل البيانات ولم تكن هناك تعديلات معلّقة
  useEffect(() => {
    if (dirty) return;
    if (parsed.kind !== "user") return;
    if (!selectedPerson) return;
    setFlags(getEffectiveFlags(parsed.role, selectedPerson));
  }, [selectedPerson, parsed.kind, parsed.role, dirty]);

  useEffect(() => {
    const onUp = () => {
      if (!dirty) setMatrixTick((n) => n + 1);
    };
    window.addEventListener("israa-permissions-update", onUp);
    return () => window.removeEventListener("israa-permissions-update", onUp);
  }, [dirty]);

  const roleDefaults = useMemo(
    () => getEffectiveFlags(parsed.role, null),
    [parsed.role, matrixTick]
  );

  const overrides = useMemo(
    () => (selectedPerson ? getUserOverridesFor(selectedPerson) : {}),
    [selectedPerson, matrixTick, dirty, flags]
  );

  const targetLabel = useMemo(() => {
    if (parsed.kind === "group") {
      if (parsed.role === "teacher") return "كل المعلّمين";
      if (parsed.role === "student") return "كل الطلاب";
      if (parsed.role === "deputy") return "نواب المشرف العام";
      return "المشرف العام";
    }
    if (selectedEntry) return selectedEntry.label;
    return "شخص غير موجود في القائمة";
  }, [parsed, selectedEntry]);

  function confirmLeaveDirty() {
    if (!dirty) return true;
    return confirm("يوجد تعديلات غير محفوظة. المتابعة بدون حفظ؟");
  }

  function selectTarget(next, { clearFilter = false } = {}) {
    if (!next || next === target) {
      if (clearFilter) setFilter("");
      return;
    }
    if (!confirmLeaveDirty()) return;
    setTarget(next);
    if (clearFilter) setFilter("");
  }

  function handleFilterChange(e) {
    const value = e.target.value;
    setFilter(value);
    const q = norm(value);
    if (!q) return;
    const hits = searchPeople(peopleIndex.list, q);
    if (!hits.length) return;
    const next = hits[0].value;
    if (next === target) return;
    if (dirty && !confirm("يوجد تعديلات غير محفوظة. المتابعة لاختيار نتيجة البحث؟")) return;
    setTarget(next);
  }

  function setFlag(permissionId, value) {
    if (parsed.kind === "group" && isCellLocked(permissionId, parsed.role)) return;
    if (parsed.kind === "user" && isUserPermissionForbidden(permissionId, parsed.role)) return;
    if (parsed.kind === "user" && !selectedPerson) {
      toast?.("اختر شخصًا صالحًا من نتائج البحث أو القائمة أولًا");
      return;
    }
    setFlags((f) => ({ ...f, [permissionId]: !!value }));
    setDirty(true);
  }

  function save() {
    if (parsed.kind === "group") {
      const matrix = getPermissionMatrix();
      const next = { ...matrix };
      Object.keys(flags).forEach((pid) => {
        if (isCellLocked(pid, parsed.role)) return;
        next[pid] = {
          ...(next[pid] || { admin: false, deputy: false, teacher: false, student: false }),
          [parsed.role]: !!flags[pid],
        };
      });
      savePermissionMatrix(next);
      setDirty(false);
      setMatrixTick((n) => n + 1);
      toast?.(
        parsed.role === "teacher"
          ? "تم حفظ صلاحيات كل المعلّمين"
          : parsed.role === "student"
            ? "تم حفظ صلاحيات كل الطلاب"
            : parsed.role === "deputy"
              ? "تم حفظ صلاحيات نواب المشرف"
              : "تم حفظ صلاحيات المشرف"
      );
      return;
    }

    if (!selectedPerson) {
      toast?.("تعذّر تحديد الشخص — اختره من نتائج البحث أو القائمة");
      return;
    }

    const base = getEffectiveFlags(parsed.role, null);
    const nextOverrides = {};
    Object.keys(flags).forEach((pid) => {
      if (isUserPermissionForbidden(pid, parsed.role)) return;
      const val = !!flags[pid];
      if (val !== !!base[pid]) nextOverrides[pid] = val;
    });
    saveUserOverridesForPerson(selectedPerson, nextOverrides, parsed.role);
    setDirty(false);
    setMatrixTick((n) => n + 1);
    toast?.(`تم حفظ صلاحيات: ${selectedEntry.label}`);
  }

  function discard() {
    reloadFlags(target, selectedEntry);
    toast?.("تم التراجع عن التعديلات غير المحفوظة");
  }

  const hasPersonal = parsed.kind === "user" && !!selectedPerson && userHasCustomOverrides(selectedPerson);

  const statusColLabel = parsed.kind === "group"
    ? (parsed.role === "teacher" ? "المعلّمين"
      : parsed.role === "student" ? "الطلاب"
        : parsed.role === "deputy" ? "النواب"
          : "المشرف")
    : "هذا الشخص";

  const groupRoleLabel = parsed.role === "teacher" ? "المعلّمين"
    : parsed.role === "student" ? "الطلاب"
      : parsed.role === "deputy" ? "النواب"
        : "المشرف";

  function resetTargetDefaults() {
    if (parsed.kind === "user") {
      if (!selectedPerson) return;
      if (!confirm(`مسح التخصيص الشخصي لـ «${targetLabel}» والعودة لصلاحيات ${groupRoleLabel}؟`)) return;
      clearUserOverridesForPerson(selectedPerson);
      setMatrixTick((n) => n + 1);
      toast?.("تمت إعادة صلاحيات المجموعة لهذا الشخص");
      return;
    }
    if (!confirm(`إعادة صلاحيات «${targetLabel}» إلى القيم الافتراضية؟`)) return;
    const defaults = buildDefaultMatrix();
    const matrix = getPermissionMatrix();
    const next = { ...matrix };
    Object.keys(defaults).forEach((pid) => {
      if (isCellLocked(pid, parsed.role)) return;
      next[pid] = {
        ...(next[pid] || { admin: false, deputy: false, teacher: false, student: false }),
        [parsed.role]: !!defaults[pid][parsed.role],
      };
    });
    savePermissionMatrix(next);
    setMatrixTick((n) => n + 1);
    toast?.("تمت إعادة الصلاحيات الافتراضية لهذه الجهة");
  }

  function resetEverything() {
    if (!confirm("إعادة كل صلاحيات الأدوار وتصفير كل التخصيصات الشخصية؟")) return;
    resetPermissionMatrix();
    resetAllUserOverrides();
    setMatrixTick((n) => n + 1);
    toast?.("تمت إعادة كل الصلاحيات للافتراضي");
  }

  const selectValue = parsed.kind === "group" || peopleIndex.byTarget[target] ? target : "";

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>تعديل الصلاحيات</h2>
            <p className="muted">
              ابحث بالاسم ثم انقر النتيجة، أو اختر مجموعة/شخصًا من القائمة. الحفظ يطبّق على الهدف الظاهر فقط.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--gold btn--sm" onClick={save} disabled={!dirty}>حفظ الصلاحيات</button>
            <button type="button" className="btn btn--gold-outline btn--sm" onClick={discard} disabled={!dirty}>تراجع</button>
            <button type="button" className="btn btn--gold-outline btn--sm" onClick={resetTargetDefaults}>
              {parsed.kind === "user" ? "مسح التخصيص الشخصي" : "إعادة افتراضي للجهة"}
            </button>
            <button type="button" className="btn btn--danger btn--sm" onClick={resetEverything}>إعادة الكل</button>
          </div>
        </div>
        {dirty && (
          <p className="muted" style={{ color: "var(--gold-300)", marginTop: 8 }}>يوجد تعديلات غير محفوظة — اضغط «حفظ الصلاحيات» لتطبيقها.</p>
        )}
      </div>

      <div className="admin-card">
        <h2>الجهة المستهدفة</h2>
        <div className="admin-form admin-form--2col" style={{ alignItems: "end" }}>
          <div className="field">
            <label htmlFor="permTarget">اختر المجموعة أو الاسم</label>
            <select
              id="permTarget"
              value={selectValue}
              onChange={(e) => selectTarget(e.target.value, { clearFilter: true })}
            >
              <option value="" disabled>اختر جهة أو شخصًا…</option>
              <optgroup label="مجموعات">
                <option value="group:admin">المشرف العام</option>
                <option value="group:deputy">نواب المشرف العام (الكل)</option>
                <option value="group:teacher">كل المعلّمين</option>
                <option value="group:student">كل الطلاب</option>
              </optgroup>
              <optgroup label={`نواب المشرف (${deputies.length})`}>
                {deputies.map((d) => {
                  const value = personTargetValue("deputy", d);
                  if (!value) return null;
                  return (
                    <option key={value} value={value}>
                      {d.name || d.email}{userHasCustomOverrides(d) ? " ★" : ""}
                    </option>
                  );
                })}
              </optgroup>
              <optgroup label={`معلّمون (${teachers.length})`}>
                {teachers.map((t) => {
                  const value = personTargetValue("teacher", t);
                  if (!value) return null;
                  return (
                    <option key={value} value={value}>
                      {t.name || t.email}{userHasCustomOverrides(t) ? " ★" : ""}
                    </option>
                  );
                })}
              </optgroup>
              <optgroup label={`طلاب (${students.length})`}>
                {students.map((s) => {
                  const value = personTargetValue("student", s);
                  if (!value) return null;
                  return (
                    <option key={value} value={value}>
                      {s.name || s.email}{userHasCustomOverrides(s) ? " ★" : ""}
                    </option>
                  );
                })}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor="permFilter">بحث بالاسم</label>
            <input
              id="permFilter"
              type="search"
              value={filter}
              onChange={handleFilterChange}
              placeholder="مثال: فاطم — تظهر النتائج بالأسفل"
              autoComplete="off"
            />
          </div>
        </div>

        {!!norm(filter) && (
          <div style={{ marginTop: 12, border: "1px solid var(--border, #ddd)", borderRadius: 10, overflow: "hidden" }}>
            {!searchHits.length ? (
              <p className="muted" style={{ margin: 0, padding: "10px 12px" }}>لا نتائج لـ «{filter.trim()}»</p>
            ) : (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 220, overflow: "auto" }}>
                {searchHits.map((hit) => {
                  const active = hit.value === target;
                  return (
                    <li key={hit.value}>
                      <button
                        type="button"
                        onClick={() => selectTarget(hit.value)}
                        style={{
                          width: "100%",
                          textAlign: "right",
                          border: 0,
                          borderBottom: "1px solid var(--border, #eee)",
                          background: active ? "rgba(201, 162, 39, 0.15)" : "transparent",
                          padding: "10px 12px",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <span>
                          <strong>{hit.label}</strong>
                          {hit.person.email ? <span className="muted" style={{ marginInlineStart: 8, fontSize: ".8rem" }}>{hit.person.email}</span> : null}
                        </span>
                        <span className="muted" style={{ fontSize: ".8rem" }}>{hit.roleAr}{active ? " · مختار" : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <p className="muted" style={{ marginTop: 12 }}>
          الهدف الحالي للتعديل والحفظ:{" "}
          <strong style={{ color: "inherit" }}>{targetLabel}</strong>
          {selectedEntry ? ` (${selectedEntry.roleAr})` : ""}
          {parsed.kind === "group"
            ? " — يُطبَّق على الجميع في هذه الجهة (ما لم يكن لديهم تخصيص شخصي)."
            : !selectedPerson
              ? " — اختر شخصًا من النتائج أو القائمة قبل التعديل."
              : hasPersonal
                ? " — لديه تخصيص شخصي (حد ذهبي / ★)."
                : " — يتبع صلاحيات مجموعته؛ أي فرق يُحفظ كتخصيص شخصي."}
        </p>
        {parsed.kind === "group" && (
          <p className="muted" style={{ fontSize: ".85rem" }}>
            {(ROLE_SUMMARIES[parsed.role] || []).join(" · ")}
          </p>
        )}
      </div>

      {PERMISSION_GROUPS.map((group) => (
        <div className="admin-card" key={group.id}>
          <h2>{group.title}</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ minWidth: 240 }}>الصلاحية</th>
                  <th style={{ width: 160 }}>الحالة لـ {statusColLabel}</th>
                  {parsed.kind === "user" && <th style={{ width: 120 }}>أصل {groupRoleLabel}</th>}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => {
                  const ok = !!flags[item.id];
                  const locked =
                    (parsed.kind === "group" && isCellLocked(item.id, parsed.role))
                    || (parsed.kind === "user" && isUserPermissionForbidden(item.id, parsed.role));
                  const customized =
                    parsed.kind === "user"
                    && Object.prototype.hasOwnProperty.call(overrides, item.id);
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.label}</strong>
                        <div className="muted" style={{ fontSize: ".72rem", marginTop: 2 }}>{item.id}</div>
                      </td>
                      <ToggleCell
                        ok={ok}
                        locked={locked}
                        customized={customized}
                        onToggle={() => setFlag(item.id, !ok)}
                      />
                      {parsed.kind === "user" && (
                        <td style={{ textAlign: "center" }}>
                          <span className={"status-pill " + (roleDefaults[item.id] ? "status-done" : "status-new")} style={{ minWidth: 64, display: "inline-block" }}>
                            {roleDefaults[item.id] ? "مسموح" : "ممنوع"}
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <div className="admin-card">
        <h2>ملاحظات</h2>
        <ul style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
          <li>البحث يعرض نتائج قابلة للنقر؛ الاسم الظاهر هو نفسه هدف الحفظ.</li>
          <li>تعديل مجموعة يغيّر قاعدة الدور؛ تعديل شخص يحفظ فرقًا فوق قاعدته.</li>
          <li>عدد التخصيصات الشخصية الحالية: {Object.keys(Store.getUserPermissions?.() || {}).length}</li>
        </ul>
        <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="btn btn--gold btn--sm" onClick={save} disabled={!dirty}>حفظ الصلاحيات</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={discard} disabled={!dirty}>تراجع</button>
        </div>
      </div>
    </section>
  );
}
