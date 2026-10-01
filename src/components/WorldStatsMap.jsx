import { useEffect, useMemo, useRef, useState } from "react";
import { fmtNum } from "../lib/format.js";

const MAX_ZOOM = 8;

let mapPromise = null;
function loadMap() {
  if (!mapPromise) {
    mapPromise = import("../data/world-map.json")
      .then((m) => m.default || m)
      .catch((e) => {
        mapPromise = null;
        throw e;
      });
  }
  return mapPromise;
}

function union(a, b) {
  const x = Math.min(a[0], b[0]);
  const y = Math.min(a[1], b[1]);
  return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
}

/** يُبقي نافذة التكبير داخل حدود الخريطة */
function clampVp([x, y, w, h], [bx, by, bw, bh]) {
  const cx = w >= bw ? bx + (bw - w) / 2 : Math.min(Math.max(x, bx), bx + bw - w);
  const cy = h >= bh ? by + (bh - h) / 2 : Math.min(Math.max(y, by), by + bh - h);
  return [cx, cy, w, h];
}

/** يوسّع إطار المنطقة ليطابق نسبة أبعاد الخريطة كاملة فلا تتشوّه */
function fitBox([x, y, w, h], ratio) {
  if (w / h < ratio) {
    const nw = h * ratio;
    return [x - (nw - w) / 2, y, nw, h];
  }
  const nh = w / ratio;
  return [x, y - (nh - h) / 2, w, nh];
}

export default function WorldStatsMap({ countries, en, active, onActive }) {
  const [map, setMap] = useState(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(null);
  const [tip, setTip] = useState(null);
  const [vp, setVp] = useState(null);
  const [hint, setHint] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const geomRef = useRef(null);
  const ptrRef = useRef({ pts: new Map(), moved: false, last: null });
  const hintTimer = useRef(0);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    loadMap().then((m) => alive && setMap(m)).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [attempt]);

  /** تكبير حول نقطة (fx, fy كنسبة من عرض/ارتفاع الخريطة) */
  function zoomAt(factor, fx = 0.5, fy = 0.5) {
    const g = geomRef.current;
    if (!g) return;
    setTip(null);
    setVp((cur) => {
      const v = cur || g.base;
      const k = Math.min(MAX_ZOOM, Math.max(1, (g.base[2] / v[2]) * factor));
      if (k <= 1.001) return null;
      const w = g.base[2] / k;
      const h = g.base[3] / k;
      const px = v[0] + fx * v[2];
      const py = v[1] + fy * v[3];
      return clampVp([px - fx * w, py - fy * h, w, h], g.bounds);
    });
  }

  function panBy(dxPx, dyPx) {
    const g = geomRef.current;
    const svg = svgRef.current;
    if (!g || !svg) return;
    const r = svg.getBoundingClientRect();
    setVp((cur) => {
      if (!cur) return cur;
      return clampVp([cur[0] - (dxPx / r.width) * cur[2], cur[1] - (dyPx / r.height) * cur[3], cur[2], cur[3]], g.bounds);
    });
  }

  function fracOf(clientX, clientY) {
    const r = svgRef.current.getBoundingClientRect();
    return [(clientX - r.left) / r.width, (clientY - r.top) / r.height];
  }

  /* عجلة الفأرة: Ctrl/⌘ + العجلة أو قرص لوحة اللمس يكبّر الخريطة وحدها بدل تكبير الصفحة */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey)) {
        if (geomRef.current?.zoomed) {
          e.preventDefault();
          panBy(-e.deltaX, -e.deltaY);
          return;
        }
        setHint(true);
        clearTimeout(hintTimer.current);
        hintTimer.current = setTimeout(() => setHint(false), 1400);
        return;
      }
      e.preventDefault();
      const [fx, fy] = fracOf(e.clientX, e.clientY);
      zoomAt(Math.exp(-e.deltaY * 0.0045), fx, fy);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      svg.removeEventListener("wheel", onWheel);
      clearTimeout(hintTimer.current);
    };
  }, [map, failed]); // eslint-disable-line react-hooks/exhaustive-deps

  function onPointerDown(e) {
    const p = ptrRef.current;
    p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    p.moved = false;
    p.last = null;
  }

  function onPointerMove(e) {
    const p = ptrRef.current;
    const prev = p.pts.get(e.pointerId);
    if (!prev) return;
    if (e.pointerType === "mouse" && e.buttons === 0) {
      p.pts.delete(e.pointerId);
      return;
    }
    const next = { x: e.clientX, y: e.clientY };
    if (p.pts.size >= 2) {
      const pts = [...p.pts.entries()].map(([id, v]) => (id === e.pointerId ? next : v));
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (p.last) {
        const [fx, fy] = fracOf((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        zoomAt(dist / p.last, fx, fy);
      }
      p.last = dist;
      p.moved = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } else if (vp) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      if (p.moved || Math.abs(dx) + Math.abs(dy) > 4) {
        if (!p.moved) e.currentTarget.setPointerCapture?.(e.pointerId);
        p.moved = true;
        setTip(null);
        panBy(dx, dy);
      } else {
        return;
      }
    }
    p.pts.set(e.pointerId, next);
  }

  function onPointerUp(e) {
    const p = ptrRef.current;
    p.pts.delete(e.pointerId);
    if (p.pts.size < 2) p.last = null;
  }

  function onClickCapture(e) {
    if (ptrRef.current.moved) {
      e.stopPropagation();
      ptrRef.current.moved = false;
    }
  }

  const byCode = useMemo(
    () => Object.fromEntries((countries || []).map((c) => [c.code, c])),
    [countries],
  );
  const max = Math.max(1, ...(countries || []).map((c) => Number(c.value) || 0));
  const total = (countries || []).reduce((s, c) => s + (Number(c.value) || 0), 0);
  const level = (code) => {
    const v = Number(byCode[code]?.value) || 0;
    return v > 0 ? Math.sqrt(v / max) : 0;
  };

  function showTip(code, e) {
    const c = byCode[code];
    if (!c) return;
    onActive?.(code);
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    const src = e?.touches?.[0] || e;
    let x = box.width / 2;
    let y = 24;
    if (src && typeof src.clientX === "number") {
      x = src.clientX - box.left;
      y = src.clientY - box.top;
    } else if (e?.currentTarget?.getBoundingClientRect) {
      const r = e.currentTarget.getBoundingClientRect();
      x = r.left + r.width / 2 - box.left;
      y = r.top - box.top;
    }
    setTip({ code, x, y });
  }

  function hideTip() {
    setTip(null);
    onActive?.(null);
  }

  if (failed) {
    return (
      <div className="wmap wmap--empty">
        <span>{en ? "The map could not be loaded." : "تعذّر تحميل الخريطة."}</span>
        <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => setAttempt((n) => n + 1)}>
          {en ? "Retry" : "إعادة المحاولة"}
        </button>
      </div>
    );
  }
  if (!map) {
    return <div className="wmap wmap--empty">{en ? "Loading map…" : "جارٍ تحميل الخريطة…"}</div>;
  }

  const [ax, ay, aw, ah] = map.views.arab;
  const outside = (countries || []).some((c) => {
    const m = map.markers[c.code];
    return Number(c.value) > 0 && m && (m[0] < ax || m[0] > ax + aw || m[1] < ay || m[1] > ay + ah);
  });
  const view = picked || (outside ? "world" : "arab");
  const setView = (v) => {
    setPicked(v);
    setVp(null);
    hideTip();
  };
  const ratio = map.width / map.height;
  const base = view === "arab" ? fitBox(map.views.arab, ratio) : map.views.world;
  const cur = vp || base;
  geomRef.current = { base, bounds: union(map.views.world, base), zoomed: !!vp };
  const vb = cur.join(" ");
  const scale = cur[2] / map.width;
  const zoomLevel = base[2] / cur[2];
  const tipRow = tip ? byCode[tip.code] : null;
  const markerCodes = Object.keys(map.markers).filter((code) => byCode[code]);
  markerCodes.sort((a, b) => (a === active) - (b === active) || level(a) - level(b));

  return (
    <div className={"wmap" + (vp ? " is-zoomed" : "")} ref={wrapRef} onMouseLeave={hideTip}>
      <div className="wmap__tools" role="group" aria-label={en ? "Map view" : "عرض الخريطة"}>
        <button type="button" className={view === "arab" ? "is-on" : ""} onClick={() => setView("arab")}>
          {en ? "Arab world" : "الوطن العربي"}
        </button>
        <button type="button" className={view === "world" ? "is-on" : ""} onClick={() => setView("world")}>
          {en ? "World" : "العالم"}
        </button>
      </div>

      <div className="wmap__zoom" role="group" aria-label={en ? "Zoom" : "التكبير"}>
        <button type="button" onClick={() => zoomAt(1.6)} disabled={zoomLevel >= MAX_ZOOM - 0.01} aria-label={en ? "Zoom in" : "تكبير"}>+</button>
        <button type="button" onClick={() => zoomAt(1 / 1.6)} disabled={!vp} aria-label={en ? "Zoom out" : "تصغير"}>−</button>
        {vp && <button type="button" onClick={() => { setVp(null); hideTip(); }} aria-label={en ? "Reset" : "إعادة الضبط"}>⟲</button>}
      </div>

      {hint && (
        <div className="wmap__hint" aria-hidden="true">
          {en ? "Use Ctrl + scroll (or pinch) to zoom the map" : "للتكبير: Ctrl + عجلة الفأرة، أو القرص بإصبعين"}
        </div>
      )}

      <svg
        ref={svgRef}
        className="wmap__svg"
        viewBox={vb}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
        onDoubleClick={(e) => { const [fx, fy] = fracOf(e.clientX, e.clientY); zoomAt(2, fx, fy); }}
        role="img"
        aria-label={en ? "Registrations by country" : "التسجيلات حسب الدولة"}
      >
        <rect x="-2000" y="-2000" width="5000" height="5000" className="wmap__sea" />
        <g className="wmap__land" strokeWidth={0.6 * scale}>
          {map.shapes.map((s, i) => {
            const row = s.c ? byCode[s.c] : null;
            const t = row ? level(s.c) : 0;
            const cls = "wmap__c" + (t > 0 ? " has-value" : "") + (active && s.c === active ? " is-active" : "");
            return (
              <path
                key={s.c || i}
                d={s.d}
                className={cls}
                tabIndex={row && t > 0 ? 0 : undefined}
                aria-label={row ? `${en ? row.en : row.ar}: ${fmtNum(row.value, true)}` : undefined}
                onMouseMove={row ? (e) => showTip(s.c, e) : undefined}
                onFocus={row ? (e) => showTip(s.c, e) : undefined}
                onBlur={row ? hideTip : undefined}
                onClick={row ? (e) => showTip(s.c, e) : undefined}
              />
            );
          })}
        </g>
        <g className="wmap__marks">
          {markerCodes.map((code) => {
            const [x, y] = map.markers[code];
            const t = level(code);
            if (!t && code !== active) return null;
            const r = (3 + t * 9) * scale;
            return (
              <g
                key={code}
                className={"wmap__mark" + (code === active ? " is-active" : "")}
                onMouseMove={(e) => showTip(code, e)}
                onClick={(e) => showTip(code, e)}
              >
                <circle cx={x} cy={y} r={r * 1.9} className="wmap__halo" />
                <circle cx={x} cy={y} r={r} className="wmap__dot" strokeWidth={1.2 * scale} />
              </g>
            );
          })}
        </g>
      </svg>

      {tipRow && (
        <div
          className="wmap__tip"
          style={{ left: Math.min(Math.max(tip.x, 70), (wrapRef.current?.clientWidth || 300) - 70), top: tip.y }}
        >
          <strong>{en ? tipRow.en : tipRow.ar}</strong>
          <span>
            {fmtNum(tipRow.value, true)} {en ? (Number(tipRow.value) === 1 ? "registration" : "registrations") : "مسجَّل"}
            {total > 0 && Number(tipRow.value) > 0 ? ` · ${Math.round((Number(tipRow.value) / total) * 100)}%` : ""}
          </span>
        </div>
      )}

      <div className="wmap__legend" aria-hidden="true">
        <b className="wmap__legend-dot" />
        <span>{en ? "Circle size = number of registrations" : "حجم الدائرة = عدد المسجّلين"}</span>
      </div>

      {total === 0 && (
        <p className="wmap__note">{en ? "No registrations by country yet." : "لا توجد تسجيلات حسب الدول بعد."}</p>
      )}
    </div>
  );
}
