"use client";

import { useEffect, useRef } from "react";

/** Counts up to e.g. "2,000+" the first time it is seen. */
export function AnimatedCounter({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    const target = Number(value.replace(/\D/g, ""));
    if (!element || !target || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const [prefix] = value.match(/^\D*/) ?? [""];
    const [suffix] = value.match(/\D*$/) ?? [""];
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1600);
        const eased = 1 - (1 - t) ** 3;
        element.textContent =
          t < 1 ? `${prefix}${Math.round(target * eased).toLocaleString("en-KE")}${suffix}` : value;
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.textContent = value;
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}
