import { useEffect, useRef, useState } from "react";

export default function Counter({ target }) {
  const ref = useRef(null);
  const [text, setText] = useState("0");
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started.current) {
            started.current = true;
            io.unobserve(e.target);
            const dur = 1800;
            const start = performance.now();
            const tick = (now) => {
              const t = Math.min(1, (now - start) / dur);
              const eased = 1 - Math.pow(1 - t, 3);
              if (t < 1) {
                setText(Math.floor(eased * target).toLocaleString("ar-EG"));
                requestAnimationFrame(tick);
              } else {
                setText(target.toLocaleString("ar-EG") + "+");
              }
            };
            requestAnimationFrame(tick);
          }
        });
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  return <span className="stat__num" ref={ref}>{text}</span>;
}
