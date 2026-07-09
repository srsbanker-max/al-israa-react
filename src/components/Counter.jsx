import { useEffect, useRef, useState } from "react";
import { fmtNum, fmtNumPlus } from "../lib/format.js";

export default function Counter({ target, en = false }) {
  const ref = useRef(null);
  const [text, setText] = useState(() => fmtNum(0, en));
  const rafRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let observer;
    let cancelled = false;

    const animate = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setText(fmtNum(0, en));
      const dur = 1800;
      const start = performance.now();
      const tick = (now) => {
        if (cancelled) return;
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.floor(eased * target);
        if (t < 1) {
          setText(fmtNum(val, en));
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setText(fmtNumPlus(target, en));
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          animate();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);

    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      observer.disconnect();
      animate();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, en]);

  return <span className="stat__num" ref={ref}>{text}</span>;
}
