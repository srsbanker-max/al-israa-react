/**
 * مزامنة تلاوة mp3quran مع أرقام آيات حفص وتظليل صفحة مصحف المدينة.
 * صفوف التوقيت: الآية 0 = استعاذة/مقدمة خارج العدّ، و1..n بعدّ الرواية.
 * مضلّعات الصفحة دائماً بترقيم حفص (نفس الشكل لرقم الصف في كل الروايات).
 */

export const HAFS_PAGE_MOSHAF = 118;
export const HAFS_SHAPE_FALLBACK = 305;

export function parsePolygon(str) {
  if (!str || str === "null") return [];
  const nums = String(str)
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push(`${nums[i]},${nums[i + 1]}`);
  return pts;
}

export function mushafViewBox(page) {
  const n = Number(page) || 1;
  return n <= 2 ? "0 0 235 235" : "0 0 345 550";
}

export function timingOnPage(row, page) {
  const pad = String(Number(page) || 1).padStart(3, "0");
  return Boolean(row?.page) && String(row.page).includes(`${pad}.svg`);
}

/** صفوف الرواية بعد حذف المقدمة (0)، مرتّبة برقم الصف */
export function cleanRows(times) {
  return (Array.isArray(times) ? times : [])
    .map((t) => ({
      ayah: Number(t.ayah),
      start_time: Number(t.start_time) || 0,
      end_time: Number(t.end_time) || 0,
      page: t.page || "",
      polygon: t.polygon && t.polygon !== "null" ? String(t.polygon) : "",
    }))
    .filter((t) => Number.isFinite(t.ayah) && t.ayah >= 1 && t.end_time > t.start_time)
    .sort((a, b) => a.ayah - b.ayah);
}

/**
 * وحدات التلاوة: كل وحدة = مقطع صوتي (أو أكثر) يقابل آية حفص أو أكثر.
 * groups: [[صف من، صف إلى، آية من، آية إلى]] حيث يختلف عدّ الرواية عن حفص.
 */
export function buildUnits(rows, count, groups) {
  const R = rows.length;
  const H = Number(count) || 0;
  if (!R || !H) return [];
  if (!groups?.length && R !== H && R !== H - 1) return [];

  const units = [];
  const push = (r1, r2, h1, h2) => {
    const a = rows[r1 - 1];
    const b = rows[r2 - 1];
    if (!a || !b) return;
    const ayahs = [];
    for (let h = h1; h <= h2; h++) ayahs.push(h);
    units.push({ ayahs, start_time: a.start_time, end_time: b.end_time });
  };

  let i = 1;
  let j = 1;
  const pair = () => {
    push(i, i, j, j);
    i += 1;
    j += 1;
  };
  for (const [r1, r2, h1, h2] of groups || []) {
    while (i < r1 && j < h1) pair();
    push(r1, r2, h1, h2);
    i = r2 + 1;
    j = h2 + 1;
  }
  while (i <= R && j <= H) pair();
  const last = units[units.length - 1];
  if (last) for (let h = j; h <= H; h++) last.ayahs.push(h);
  return units;
}

export function unitIndexOf(units, ayah) {
  const n = Number(ayah);
  return (units || []).findIndex((u) => u.ayahs.includes(n));
}

export function unitForAyah(units, ayah) {
  const k = unitIndexOf(units, ayah);
  return k >= 0 ? units[k] : null;
}

/** آخر آية حفص تغطيها الوحدة الجارية — للانتقال بعدها */
export function unitLastAyah(units, ayah) {
  const u = unitForAyah(units, ayah);
  return u ? u.ayahs[u.ayahs.length - 1] : Number(ayah);
}

/** أشكال التظليل بترقيم حفص: من حفص أولاً، ثم أي صف رواية بنفس الرقم */
export function buildShapes(count, ...sources) {
  const H = Number(count) || 0;
  const byAyah = new Map();
  for (const rows of sources) {
    for (const t of rows || []) {
      if (t.ayah < 1 || t.ayah > H || byAyah.has(t.ayah)) continue;
      if (t.page && parsePolygon(t.polygon).length >= 3) {
        byAyah.set(t.ayah, { ayah: t.ayah, page: t.page, polygon: t.polygon });
      }
    }
  }
  return [...byAyah.values()].sort((a, b) => a.ayah - b.ayah);
}

export function ayahPlayPlan({ clipSrc, surahSrc, tRow }) {
  if (clipSrc) return { src: clipSrc, seek: 0, endAt: 0, whole: false };
  if (tRow && Number(tRow.end_time) > Number(tRow.start_time)) {
    return {
      src: surahSrc,
      seek: Number(tRow.start_time) / 1000,
      endAt: Number(tRow.end_time) / 1000,
      whole: false,
    };
  }
  return { src: surahSrc, seek: 0, endAt: 0, whole: true };
}

/** is-on للآية المتلوّة (أو آيات وحدتها)، is-prev للوحدة السابقة مباشرة */
export function ayahMark(n, current, units) {
  const a = Number(n);
  const c = Number(current);
  if (units?.length) {
    const k = unitIndexOf(units, c);
    if (k >= 0) {
      if (units[k].ayahs.includes(a)) return "is-on";
      if (k > 0 && units[k - 1].ayahs.includes(a)) return "is-prev";
      return "";
    }
  }
  if (a === c) return "is-on";
  if (a === c - 1) return "is-prev";
  return "";
}
