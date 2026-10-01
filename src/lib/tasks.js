/** مساعدات مواعيد تسليم الواجبات */

export function todayISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** يوحّد موعد التسليم إلى YYYY-MM-DD */
export function taskDueDay(due) {
  if (!due) return "";
  const s = String(due).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  try {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return todayISO(d);
  } catch (e) { /* ignore */ }
  return "";
}

export function isTaskDueToday(task, today = todayISO()) {
  if (!task || task.done) return false;
  const day = taskDueDay(task.due);
  return !!day && day === today;
}

export function isTaskOverdue(task, today = todayISO()) {
  if (!task || task.done) return false;
  const day = taskDueDay(task.due);
  return !!day && day < today;
}

/** واجبات يوم التسليم (غير منجزة) */
export function tasksDueToday(tasks, today = todayISO()) {
  return (tasks || []).filter((t) => isTaskDueToday(t, today));
}

/** واجبات متأخرة لم تُنجَز بعد */
export function tasksOverdue(tasks, today = todayISO()) {
  return (tasks || []).filter((t) => isTaskOverdue(t, today));
}

export function taskReminderTone(task, today = todayISO()) {
  if (isTaskDueToday(task, today)) return "today";
  if (isTaskOverdue(task, today)) return "overdue";
  return "";
}
