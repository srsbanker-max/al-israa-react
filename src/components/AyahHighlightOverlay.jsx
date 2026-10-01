import { ayahMark, mushafViewBox, parsePolygon, timingOnPage } from "../lib/ayahTiming.js";

export default function AyahHighlightOverlay({ shapes, units, ayah, page, onPick }) {
  const marked = (shapes || [])
    .filter((t) => timingOnPage(t, page))
    .map((t) => ({ ...t, mark: ayahMark(t.ayah, ayah, units) }))
    .filter((t) => t.mark)
    .sort((a, b) => (a.mark === "is-on") - (b.mark === "is-on") || a.ayah - b.ayah);
  if (!marked.length) return null;

  return (
    <svg className="mushaf-hl" viewBox={mushafViewBox(page)} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {marked.map((t) => (
        <polygon
          key={t.ayah}
          className={"mushaf-hl__poly " + t.mark}
          points={parsePolygon(t.polygon).join(" ")}
          onClick={(e) => {
            e.preventDefault();
            onPick?.(t.ayah);
          }}
        />
      ))}
    </svg>
  );
}
