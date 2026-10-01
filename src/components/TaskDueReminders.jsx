import { useMemo } from "react";
import { tasksDueToday, tasksOverdue, todayISO } from "../lib/tasks.js";

function fmtD(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  } catch (e) {
    return d;
  }
}

/**
 * خانة تذكير واجبات يوم التسليم — للطالب أو المعلّم.
 * @param {'student'|'teacher'} variant
 */
export default function TaskDueReminders({
  tasks = [],
  students = [],
  variant = "student",
  onOpenAll,
  onOpenTask,
}) {
  const today = todayISO();
  const dueToday = useMemo(() => tasksDueToday(tasks, today), [tasks, today]);
  const overdue = useMemo(() => tasksOverdue(tasks, today), [tasks, today]);
  const nameOf = (id) => {
    const s = (students || []).find((r) => r.id === id);
    return s?.name || "طالب";
  };

  const isTeacher = variant === "teacher";
  const hasAny = dueToday.length > 0 || overdue.length > 0;

  return (
    <div className={"admin-card task-due-box" + (hasAny ? " task-due-box--alert" : "")}>
      <div className="task-due-box__head">
        <div>
          <h2>{isTeacher ? "تذكير واجبات الطلاب اليوم" : "تذكير واجباتي اليوم"}</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {isTeacher
              ? "واجبات طلابك التي يحين موعد تسليمها اليوم — للمتابعة والتذكير."
              : "واجبات يحين موعد تسليمها اليوم — ذكّر نفسك وأرسل الحل لمعلّمك."}
          </p>
        </div>
        {onOpenAll && (
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={onOpenAll}>
            {isTeacher ? "عرض الحلول" : "كل الواجبات"}
          </button>
        )}
      </div>

      {!hasAny ? (
        <p className="task-due-box__empty">لا توجد واجبات مستحقة اليوم. يوم موفّق 🌿</p>
      ) : (
        <div className="task-due-list">
          {dueToday.length > 0 && (
            <div className="task-due-group">
              <h3 className="task-due-group__title">مستحقة اليوم ({dueToday.length})</h3>
              {dueToday.map((t) => (
                <div key={t.id} className="task-due-item task-due-item--today">
                  <div className="task-due-item__main">
                    <b>{t.title}</b>
                    <span className="task-due-item__meta">
                      {isTeacher ? <>الطالب: {nameOf(t.studentId)} · </> : null}
                      التسليم: {fmtD(t.due)}
                      {t.submission ? " · أُرسل الحل" : " · بانتظار الحل"}
                      {t.note ? ` · ${t.note}` : ""}
                    </span>
                  </div>
                  <span className="status-pill status-new">اليوم</span>
                  {onOpenTask && (
                    <button type="button" className="btn btn--gold btn--sm" onClick={() => onOpenTask(t)}>
                      {isTeacher ? "متابعة" : "أنجز الآن"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {overdue.length > 0 && (
            <div className="task-due-group">
              <h3 className="task-due-group__title">متأخرة ({overdue.length})</h3>
              {overdue.map((t) => (
                <div key={t.id} className="task-due-item task-due-item--overdue">
                  <div className="task-due-item__main">
                    <b>{t.title}</b>
                    <span className="task-due-item__meta">
                      {isTeacher ? <>الطالب: {nameOf(t.studentId)} · </> : null}
                      كان التسليم: {fmtD(t.due)}
                      {t.submission ? " · أُرسل الحل" : " · لم يُرسل بعد"}
                    </span>
                  </div>
                  <span className="status-pill status-late">متأخر</span>
                  {onOpenTask && (
                    <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => onOpenTask(t)}>
                      {isTeacher ? "متابعة" : "أنجز الآن"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
