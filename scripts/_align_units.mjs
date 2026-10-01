import { readFileSync, writeFileSync } from "node:fs";

const raw = JSON.parse(readFileSync("scripts/_timing_raw.json", "utf8"));
const AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const READS = [270, 120, 65, 269, 296];
const SHAPES = [[1, 1, 0], [1, 2, 1], [2, 1, 1], [1, 3, 2.2], [3, 1, 2.2], [2, 3, 2.6], [3, 2, 2.6]];

function rowsOf(read, s) {
  return (raw[read][s] || []).filter((t) => t.a >= 1).sort((x, y) => x.a - y.a);
}

function hafsDur(s) {
  const n = AYAH_COUNTS[s - 1];
  let rows = rowsOf(118, s);
  if (rows.length !== n) rows = rowsOf(305, s);
  return rows.map((t) => t.e - t.s);
}

function align(rd, hd) {
  const tot = rd.reduce((a, b) => a + b, 0) / hd.reduce((a, b) => a + b, 0);
  const first = dp(rd, hd, () => tot, 3);
  const pairs = [];
  let i = 0, j = 0;
  for (const g of [...first, [Infinity, Infinity, Infinity, Infinity]]) {
    while (i + 1 < g[0] && j + 1 < g[2] && i < rd.length && j < hd.length) { pairs.push([j, rd[i] / Math.max(1, hd[j])]); i++; j++; }
    if (g[0] === Infinity) break;
    i = g[1]; j = g[3];
  }
  const tempo = (jj) => {
    const near = pairs.filter(([h]) => Math.abs(h - jj) <= 8).map(([, r]) => r).sort((a, b) => a - b);
    return near.length >= 3 ? near[Math.floor(near.length / 2)] : tot;
  };
  return dp(rd, hd, tempo, 1.2);
}

function dp(rd, hd, tempoAt, basePen) {
  const R = rd.length, H = hd.length;
  const pr = [0], ph = [0];
  rd.forEach((d, i) => pr.push(pr[i] + d));
  hd.forEach((d, i) => ph.push(ph[i] + d));
  const INF = 1e18;
  const cost = Array.from({ length: R + 1 }, () => new Float64Array(H + 1).fill(INF));
  const back = Array.from({ length: R + 1 }, () => new Int8Array(H + 1).fill(-1));
  cost[0][0] = 0;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= H; j++) {
    if (cost[i][j] >= INF) continue;
    SHAPES.forEach(([di, dj, pen], k) => {
      const ni = i + di, nj = j + dj;
      if (ni > R || nj > H) return;
      const r = (pr[ni] - pr[i]) / Math.max(1, ph[nj] - ph[j]) / tempoAt(j);
      const c = cost[i][j] + Math.abs(Math.log(Math.max(r, 1e-3))) * 3 + pen * basePen;
      if (c < cost[ni][nj]) { cost[ni][nj] = c; back[ni][nj] = k; }
    });
  }
  const groups = [];
  let i = R, j = H;
  while (i > 0 || j > 0) {
    const [di, dj] = SHAPES[back[i][j]];
    if (di !== 1 || dj !== 1) groups.push([i - di + 1, i, j - dj + 1, j]);
    i -= di; j -= dj;
  }
  return groups.reverse();
}

const map = {};
for (const read of READS) {
  const lines = [];
  for (let s = 1; s <= 114; s++) {
    const rows = rowsOf(read, s);
    const n = AYAH_COUNTS[s - 1];
    if (rows.length === n) continue;
    const g = align(rows.map((t) => t.e - t.s), hafsDur(s));
    (map[read] ||= {})[s] = g;
    lines.push(`${s}(${rows.length}/${n}): ${g.map((x) => `r${x[0]}-${x[1]}=h${x[2]}-${x[3]}`).join(" ")}`);
  }
  console.log(`== ${read}\n  ${lines.join("\n  ")}`);
}
writeFileSync("scripts/_units_map.json", JSON.stringify(map));
writeFileSync(
  "src/lib/ayahUnitsMap.js",
  "/** مواءمة مقاطع تلاوة mp3quran (عدّ الرواية) مع أرقام آيات حفص: [مقطع من، إلى، آية حفص من، إلى] — مولَّد بـ scripts/_align_units.mjs */\n"
  + `export const UNIT_GROUPS = ${JSON.stringify(map)};\n`,
);
