/**
 * يولّد src/data/world-map.json من بيانات Natural Earth (حزمة world-atlas، ملكية عامة):
 * مسارات الدول بإسقاط Natural Earth، ومواضع علامات دول الإحصاء، وإطاري عرض (العالم / الوطن العربي).
 * التشغيل: node scripts/build-world-map.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { COUNTRY_CATALOG } from "../src/lib/academyStats.js";

const world = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-110m.json", import.meta.url)));
const W = 1000;

const land = feature(world, world.objects.countries);
land.features = land.features.filter((f) => f.id !== "010");

const projection = geoNaturalEarth1().fitWidth(W, land);
const path = geoPath(projection).digits(1);
const [[, y0], [, y1]] = path.bounds(land);
projection.translate([projection.translate()[0], projection.translate()[1] - y0 + 6]);
const H = Math.ceil(y1 - y0 + 12);

const byNum = Object.fromEntries(COUNTRY_CATALOG.map((c) => [c.num, c.code]));
const shapes = land.features.map((f) => ({ c: byNum[f.id] || "", d: path(f) }));

const markers = {};
COUNTRY_CATALOG.forEach((c) => {
  const [x, y] = projection([c.lon, c.lat]);
  markers[c.code] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
});

const box = (lon0, lat0, lon1, lat1) => {
  const pts = [[lon0, lat0], [lon1, lat0], [lon0, lat1], [lon1, lat1], [(lon0 + lon1) / 2, lat1]].map(projection);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y].map((n) => Math.round(n));
};

const out = {
  source: "Natural Earth 1:110m via world-atlas (public domain)",
  width: W,
  height: H,
  views: { world: [0, 0, W, H], arab: box(-18, 3, 62, 40) },
  shapes,
  markers,
};
writeFileSync(new URL("../src/data/world-map.json", import.meta.url), JSON.stringify(out));
console.log(`shapes ${shapes.length}, tagged ${shapes.filter((s) => s.c).length}, size ${JSON.stringify(out).length}, H ${H}, arab ${out.views.arab}`);
console.log("catalog without shape:", COUNTRY_CATALOG.filter((c) => !shapes.some((s) => s.c === c.code)).map((c) => c.code).join(" "));
