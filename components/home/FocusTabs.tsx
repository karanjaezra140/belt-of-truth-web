"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { cn } from "@/lib/utils";

export type FocusTab = {
  id: string;
  title: string;
  emoji?: string;
  description: string;
  photo?: string;
};

export function FocusTabs({ tabs }: { tabs: FocusTab[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const tab = tabs[active];

  function onKeyDown(event: React.KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + tabs.length) % tabs.length;
    setActive(next);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  }

  return (
    <div data-reveal className="notch grid overflow-hidden bg-white shadow-xl lg:grid-cols-[1.15fr_1fr]">
      <div className="p-6 md:p-10">
        <div
          ref={list}
          role="tablist"
          aria-label="Focus areas"
          onKeyDown={onKeyDown}
          className="grid grid-cols-2 gap-2 border-b border-gray-200 pb-6 sm:grid-cols-4"
        >
          {tabs.map((item, i) => (
            <button
              key={item.id}
              id={`focus-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls="focus-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                "notch-sm flex flex-col items-center gap-2 px-2 py-4 text-center text-sm font-bold transition-all duration-300",
                i === active
                  ? "bg-navy-800 text-white shadow-lg"
                  : "text-gray-700 hover:-translate-y-1 hover:bg-gold-500/20"
              )}
            >
              <span aria-hidden className={cn("text-3xl transition-transform", i === active && "scale-110")}>
                {item.emoji ?? "✦"}
              </span>
              {item.title}
            </button>
          ))}
        </div>
        <div
          key={active}
          id="focus-panel"
          role="tabpanel"
          aria-labelledby={`focus-tab-${active}`}
          className="animate-rise pt-7"
        >
          <h3 className="font-display text-2xl font-bold text-navy-950">{tab.title}</h3>
          <p className="mt-4 min-h-24 text-lg leading-relaxed text-gray-700">{tab.description}</p>
          <Button href="/contact" variant="navy" className="mt-6">
            Talk to a mentor
          </Button>
        </div>
      </div>
      <div className="group relative min-h-72">
        <Photo
          key={tab.id}
          src={tab.photo}
          alt={tab.title}
          emoji={tab.emoji}
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="absolute inset-0 animate-pop"
        />
      </div>
    </div>
  );
}
