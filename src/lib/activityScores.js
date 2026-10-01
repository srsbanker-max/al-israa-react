/** درجات الواجبات والإنجازات من 100 */

export function parseScore100(v) {
  if (v === "" || v == null) return "";
  const n = Number(v);
  if (!Number.isFinite(n)) return "";
  return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
}

export function hasScore(item) {
  if (!item) return false;
  const n = Number(item.score);
  return Number.isFinite(n) && item.score !== "" && item.score != null;
}

export function averageScores(items) {
  const nums = (items || [])
    .map((i) => Number(i.score))
    .filter((n) => Number.isFinite(n));
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}
