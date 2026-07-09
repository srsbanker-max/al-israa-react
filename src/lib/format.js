const arNumFmt = new Intl.NumberFormat("ar-SA", { numberingSystem: "arab", useGrouping: true });
const enNumFmt = new Intl.NumberFormat("en-US", { numberingSystem: "latn", useGrouping: true });
const WESTERN_COMMA = ",";

/** Normalize any locale grouping separator to Western comma (,). */
function normalizeGrouping(s) {
  return s.replace(/[\u066C\u060C]/g, WESTERN_COMMA);
}

/** Format integer — Arabic digits with , or Western digits with ,. */
export function fmtNum(n, en = false) {
  const v = Number(n);
  if (!Number.isFinite(v)) return en ? "0" : "٠";
  const s = (en ? enNumFmt : arNumFmt).format(Math.round(v));
  return en ? s : normalizeGrouping(s);
}

/** Stat-style number with + (Arabic: +٥,٢٠٠ — English: 5,200+). */
export function fmtNumPlus(n, en = false) {
  const s = fmtNum(n, en);
  return en ? `${s}+` : `+${s}`;
}

/** Percentage (English: 45% — Arabic: ٤٥٪). */
export function fmtPct(n, en = false) {
  const s = fmtNum(n, en);
  return en ? `${s}%` : `${s}٪`;
}

/** Exam or score display. */
export function fmtScore(score, max = 100, en = false) {
  if (score === "" || score == null) return "—";
  return en ? `${fmtNum(score, true)} / ${fmtNum(max, true)}` : `${fmtNum(score)} من ${fmtNum(max)}`;
}

/** Juz count with correct plural. */
export function fmtJuz(n, en = false) {
  const v = Number(n);
  if (en) return v === 1 ? "1 part" : `${fmtNum(v, true)} parts`;
  if (v === 0) return "٠ جزء";
  if (v === 1) return "جزء واحد";
  if (v === 2) return "جزءان";
  if (v >= 3 && v <= 10) return `${fmtNum(v)} أجزاء`;
  return `${fmtNum(v)} جزءًا`;
}
