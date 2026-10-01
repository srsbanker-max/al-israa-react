import { writeFileSync } from "node:fs";

const READS = [118, 270, 120, 65, 269, 296, 305];
const AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

const out = {};
const jobs = [];
for (const r of READS) for (let s = 1; s <= 114; s++) jobs.push([r, s]);

async function one([r, s]) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${r}`);
      const j = await res.json();
      (out[r] ||= {})[s] = (Array.isArray(j) ? j : []).map((t) => ({
        a: Number(t.ayah), s: Number(t.start_time), e: Number(t.end_time),
        p: t.polygon && t.polygon !== "null" ? String(t.polygon) : "", g: t.page || "",
      }));
      return;
    } catch (_) { await new Promise((ok) => setTimeout(ok, 500)); }
  }
  (out[r] ||= {})[s] = null;
}

let k = 0;
await Promise.all(Array.from({ length: 10 }, async () => {
  while (k < jobs.length) await one(jobs[k++]);
}));
writeFileSync("scripts/_timing_raw.json", JSON.stringify(out));

for (const r of READS) {
  const diff = [];
  const gaps = [];
  let polySame = 0, polyTot = 0;
  for (let s = 1; s <= 114; s++) {
    const rows = (out[r][s] || []).filter((t) => t.a >= 1);
    const max = rows.length ? Math.max(...rows.map((t) => t.a)) : 0;
    if (max !== AYAH_COUNTS[s - 1]) diff.push(`${s}:${max}/${AYAH_COUNTS[s - 1]}`);
    const set = new Set(rows.map((t) => t.a));
    for (let a = 1; a <= max; a++) if (!set.has(a)) gaps.push(`${s}.${a}`);
    const h = out[118][s] || [];
    rows.forEach((t) => { const hh = h.find((x) => x.a === t.a); if (hh && t.p) { polyTot++; if (hh.p === t.p) polySame++; } });
  }
  console.log(`read ${r}: countDiff ${diff.length} [${diff.join(" ")}]`);
  console.log(`   gaps ${gaps.length} [${gaps.slice(0, 30).join(" ")}] polySameAsHafs ${polySame}/${polyTot}`);
}
