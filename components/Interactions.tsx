"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// One small script for every hover and scroll effect on the site. Listeners
// are attached once to the window and only change CSS variables, so adding
// more cards costs nothing.
export function Interactions() {
  const pathname = usePathname();
  const ring = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  // Reveal sections as they enter the screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    const watch = () =>
      document.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => observer.observe(el));
    watch();
    // Filtering the shop or loading more adds new elements later.
    const added = new MutationObserver(watch);
    added.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      added.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let frame = 0;
    let pointer: PointerEvent | null = null;

    function draw() {
      frame = 0;
      if (progress.current) {
        const room = document.documentElement.scrollHeight - innerHeight;
        progress.current.style.transform = `scaleX(${room > 0 ? scrollY / room : 0})`;
      }
      if (!pointer) return;
      const target = pointer.target as Element | null;
      const card = target?.closest?.<HTMLElement>(".glow-card");
      if (card) {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--x", `${pointer.clientX - box.left}px`);
        card.style.setProperty("--y", `${pointer.clientY - box.top}px`);
      }
      if (ring.current) {
        const active = Boolean(target?.closest?.("a, button, summary, label, [role=tab]"));
        ring.current.style.opacity = "1";
        ring.current.style.transform = `translate(${pointer.clientX - 18}px, ${pointer.clientY - 18}px) scale(${active ? 1.5 : 1})`;
      }
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const onMove = (event: PointerEvent) => {
      pointer = event;
      schedule();
    };
    const onLeave = () => {
      if (ring.current) ring.current.style.opacity = "0";
    };

    draw();
    window.addEventListener("scroll", schedule, { passive: true });
    if (canHover) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={progress}
        aria-hidden
        className="fixed inset-x-0 top-0 z-[70] h-1 origin-left scale-x-0 bg-gold-500"
      />
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90] h-9 w-9 rounded-full border-2 border-gold-500 opacity-0 transition-[transform,opacity] duration-150 ease-out motion-reduce:hidden"
      />
    </>
  );
}
