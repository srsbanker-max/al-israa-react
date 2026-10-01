import { useMemo, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove, apiSave } from "../../lib/persist.js";
import {
  fmtTime,
  TYPE_LABEL,
  TYPE_CLASS,
  defaultWeekStart,
  filterScheduleByWeek,
  dateOfDayInWeek,
  formatYmdShort,
  formatWeekLabel,
  normalizeWeekStart,
} from "../../lib/calendar.js";
import ExportBar from "../ExportBar.jsx";
import WeekNav from "../WeekNav.jsx";
import { buildScheduleReport } from "../../lib/reports.js";

/**
 * جدول حلقات المعلّم: إضافة/تعديل/حذف مواعيده فقط، وتظهر في الجدول العام بالموقع.
 */
export default function TeacherSchedulePanel({
  schedule = [],
  teacherName = "",
  teacherGender = "",
  teacherPrograms = null,
  reload,
  toast,
  canEdit = true,
}) {
  const name = (teacherName || "").trim();
  const programs = useMemo(() => {
    const own = Array.isArray(teacherPrograms) ? teacherPrograms.filter(Boolean) : [];
    return own.length ? own : (Store.PROGRAMS || []);
  }, [teacherPrograms]);

  const [weekStart, setWeekStart] = useState(() => defaultWeekStart());

  const mySchedule = useMemo(
    () => filterScheduleByWeek(
      (schedule || []).filter((e) => (e.teacher || "").trim() === name),
      weekStart
    )
      .slice()
      .sort((a, b) => (Store.DAYS.indexOf(a.day) - Store.DAYS.indexOf(b.day)) || String(a.time).localeCompare(String(b.time))),
    [schedule, name, weekStart]
  );

  const empty = () => ({
    day: Store.DAYS[0],
    time: "",
    type: "recite",
    program: "",
    title: "",
    gender: teacherGender === "female" ? "female" : teacherGender === "male" ? "male" : "",
    weekStart: weekStart || defaultWeekStart(),
  });
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    if (!canEdit) return;
    if (!name) { toast?.("لا يمكن حفظ الموعد بدون اسم المعلّم"); return; }
    const entry = {
      day: form.day,
      time: form.time,
      type: form.type || "recite",
      program: form.program || "",
      title: form.title.trim(),
      teacher: name,
      gender: form.gender || "",
      weekStart: form.weekStart || weekStart || defaultWeekStart(),
    };
    if (!entry.title || !entry.time) { toast?.("أدخل العنوان والوقت"); return; }

    if (editId) {
      const row = schedule.find((r) => r.id === editId);
      if (!row || (row.teacher || "").trim() !== name) {
        toast?.("لا يمكنك تعديل موعد لمعلّم آخر");
        return;
      }
      persistLocal(
        () => Store.updateSchedule(editId, entry),
        async () => {
          await apiPatch("schedule", editId, entry);
          const hit = Store.getSchedule().find((r) => r.id === editId);
          const liveEntry = hit ? Store.syncLiveFromSchedule(hit) : null;
          const payload = Store.livePayloadForApi(liveEntry);
          if (payload) await apiSave("live", payload);
        }
      );
      toast?.("تم تحديث الموعد لهذا الأسبوع");
      setEditId("");
    } else {
      persistLocal(
        () => Store.addSchedule(entry),
        async () => {
          await apiAdd("schedule", entry);
          const liveEntry = Store.getLiveSessions().find(
            (l) => l.scheduleId === entry.id || l.id === "live_" + entry.id
          ) || Store.syncLiveFromSchedule(entry);
          const payload = Store.livePayloadForApi(liveEntry);
          if (payload) await apiSave("live", payload);
        }
      );
      toast?.("تمت إضافة الموعد لهذا الأسبوع");
    }
    setWeekStart(entry.weekStart);
    reload?.();
    setForm(empty());
  }

  function startEdit(row) {
    if (!canEdit) return;
    if ((row.teacher || "").trim() !== name) return;
    setEditId(row.id);
    const ws = normalizeWeekStart(row) || weekStart || defaultWeekStart();
    setWeekStart(ws);
    setForm({
      day: row.day || Store.DAYS[0],
      time: row.time || "",
      type: row.type || "recite",
      program: row.program || "",
      title: row.title || "",
      gender: row.gender || "",
      weekStart: ws,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function remove(id) {
    if (!canEdit) return;
    const row = schedule.find((r) => r.id === id);
    if (!row || (row.teacher || "").trim() !== name) {
      toast?.("لا يمكنك حذف موعد لمعلّم آخر");
      return;
    }
    if (!confirm("حذف هذا الموعد من جدولك والجدول العام؟")) return;
    const liveId = "live_" + id;
    persistLocal(
      () => Store.removeSchedule(id),
      async () => {
        await apiRemove("schedule", id);
        await apiRemove("live", liveId).catch(() => null);
      }
    );
    reload?.();
    toast?.("تم حذف الموعد");
    if (editId === id) { setEditId(""); setForm(empty()); }
  }

  const report = buildScheduleReport(mySchedule, []);

  return (
    <section className="admin-panel active">
      {canEdit && (
        <div className="admin-card">
          <h2>{editId ? "تعديل موعد في جدولك" : "إضافة موعد / درس / لقاء"}</h2>
          <p className="muted">
            اربط الموعد بأسبوع 2026 محدّد — يظهر في الجدول العام وفي المباشر لذلك الأسبوع فقط.
          </p>
          <form className="admin-form" onSubmit={submit}>
            <div className="field field--full">
              <label>أسبوع الموعد</label>
              <WeekNav
                value={form.weekStart || weekStart}
                onChange={(w) => {
                  setWeekStart(w);
                  setForm((f) => ({ ...f, weekStart: w }));
                }}
              />
            </div>
            <div className="field">
              <label>اليوم</label>
              <select value={form.day} onChange={set("day")} required>
                {Store.DAYS.map((d) => {
                  const ymd = dateOfDayInWeek(form.weekStart || weekStart, d);
                  return <option key={d} value={d}>{d}{ymd ? ` · ${formatYmdShort(ymd)}` : ""}</option>;
                })}
              </select>
            </div>
            <div className="field">
              <label>الوقت</label>
              <input type="time" value={form.time} onChange={set("time")} required />
            </div>
            <div className="field">
              <label>النوع</label>
              <select value={form.type} onChange={set("type")}>
                <option value="recite">تسميع</option>
                <option value="lesson">درس</option>
                <option value="memorize">حفظ</option>
                <option value="exam">اختبار</option>
              </select>
            </div>
            <div className="field">
              <label>البرنامج</label>
              <select value={form.program} onChange={set("program")}>
                <option value="">عام</option>
                {programs.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field">
              <label>مخصّص لـ</label>
              <select value={form.gender} onChange={set("gender")}>
                <option value="">الجميع</option>
                <option value="male">ذكور</option>
                <option value="female">إناث</option>
              </select>
            </div>
            <div className="field field--full">
              <label>العنوان</label>
              <input type="text" value={form.title} onChange={set("title")} required placeholder="عنوان الحلقة" />
            </div>
            <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة الموعد"}</button>
            {editId && (
              <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => { setEditId(""); setForm(empty()); }}>إلغاء</button>
            )}
          </form>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>جدول حلقاتي</h2>
            <p className="muted">{formatWeekLabel(weekStart)}</p>
          </div>
          <ExportBar
            title="جدول المعلّم"
            filename={report.filename}
            headers={report.headers}
            rows={report.rows}
            stats={report.stats}
            toast={toast}
          />
        </div>
        <WeekNav value={weekStart} onChange={(w) => { setWeekStart(w); setForm((f) => ({ ...f, weekStart: w })); }} />
        <div className="admin-table-wrap" style={{ marginTop: 14 }}>
          <table className="admin-table">
            <thead>
              <tr><th>اليوم / التاريخ</th><th>الوقت</th><th>العنوان</th><th>النوع</th><th>البرنامج</th>{canEdit && <th />}</tr>
            </thead>
            <tbody>
              {!mySchedule.length ? (
                <tr><td colSpan={canEdit ? 6 : 5} className="schedule__empty">لا مواعيد في هذا الأسبوع.</td></tr>
              ) : mySchedule.map((e) => {
                const ymd = dateOfDayInWeek(normalizeWeekStart(e) || weekStart, e.day);
                return (
                  <tr key={e.id}>
                    <td>{e.day}{ymd ? ` · ${formatYmdShort(ymd)}` : ""}{!normalizeWeekStart(e) ? " · أسبوعي" : ""}</td>
                    <td>{fmtTime(e.time)}</td>
                    <td>{e.title}</td>
                    <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{TYPE_LABEL(e.type)}</span></td>
                    <td>{e.program || "عام"}</td>
                    {canEdit && (
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEdit(e)}>تعديل</button>{" "}
                        <button className="icon-btn" title="حذف" onClick={() => remove(e.id)}>✕</button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
