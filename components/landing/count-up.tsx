"use client";

import * as React from "react";

/* A number that counts up the first time it's seen. The page is sent with the finished number, so search engines,
   visitors without JavaScript and anyone who prefers less motion always get the real thing. */
export function CountUp({ value }: { value: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    const m = value.match(/^(\D*)([\d,]+)(.*)$/);
    if (!el || !m || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(m[2].replace(/,/g, ""));
    if (!target) return;
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1400);
          const n = Math.round(target * (1 - Math.pow(1 - p, 3)));
          el.textContent = p < 1 ? `${m[1]}${n}${m[3]}` : value;
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}
