/** درجات جلسات المحفّظ الذاتي — منفصلة عن المعدّل العام للمواد */

export function sessionScore(correct, mistakes) {
  const c = Number(correct) || 0;
  const m = Number(mistakes) || 0;
  const total = c + m;
  if (total <= 0) return null;
  return Math.round((c / total) * 100);
}

function normEmail(v) {
  return String(v || "").trim().toLowerCase();
}

export function rowMatchesStudent(row, student) {
  if (!row || !student) return false;
  const id = String(student.id || "").trim();
  const email = normEmail(student.email);
  if (id && String(row.studentId || "").trim() === id) return true;
  if (email && normEmail(row.studentEmail) === email) return true;
  return false;
}

export function scoresForStudent(rows, student) {
  return (rows || [])
    .filter((r) => rowMatchesStudent(r, student))
    .slice()
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export function scoresForStudents(rows, students) {
  const list = students || [];
  return (rows || []).filter((r) => list.some((s) => rowMatchesStudent(r, s)));
}

export function averageMuhaffiz(rows) {
  const nums = (rows || [])
    .map((r) => Number(r.score))
    .filter((n) => Number.isFinite(n));
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

export function methodLabel(method, en = false) {
  if (method === "shown") return en ? "Shown text" : "نص ظاهر";
  return en ? "Hidden text" : "نص مخفي";
}

export function strictLabel(level, en = false) {
  if (level === "easy") return en ? "Easy" : "سهل";
  if (level === "hard") return en ? "Strict" : "دقيق";
  return en ? "Medium" : "متوسط";
}
