"use client";

import { useState, useSyncExternalStore } from "react";
import { HiCheck, HiOutlineRefresh } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { CHALLENGE } from "@/lib/challenge";
import { cn } from "@/lib/utils";

// Progress stays on the visitor's own device. Nothing is sent to the server.
const KEY = "bt-challenge-v1";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const readSaved = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
function save(days: number[]) {
  try {
    localStorage.setItem(KEY, days.join(","));
  } catch {
    // Private browsing: progress is simply not remembered.
  }
  listeners.forEach((listener) => listener());
}

export function TruthChallenge() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => "");
  const done = saved ? saved.split(",").map(Number) : [];
  const nextDay = CHALLENGE.findIndex((_, i) => !done.includes(i));
  const [chosen, setChosen] = useState<number | null>(null);
  const day = chosen ?? (nextDay === -1 ? CHALLENGE.length - 1 : nextDay);
  const item = CHALLENGE[day];
  const isDone = done.includes(day);
  const finished = nextDay === -1;

  function toggle() {
    save(isDone ? done.filter((d) => d !== day) : [...done, day].sort());
    if (!isDone) setChosen(null);
  }

  return (
    <div data-reveal className="notch overflow-hidden bg-navy-950 text-white shadow-2xl">
      <div className="p-6 md:p-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-bold md:text-[42px]">The 7-Day Truth Challenge</h2>
          <p className="font-semibold text-gold-500" aria-live="polite">
            {done.length} of 7 days done
          </p>
        </div>

        <div className="mt-8 grid grid-cols-7 gap-1.5 md:gap-3">
          {CHALLENGE.map((entry, i) => (
            <button
              key={entry.title}
              type="button"
              aria-label={`Day ${i + 1}: ${entry.title}${done.includes(i) ? ", done" : ""}`}
              aria-pressed={i === day}
              onClick={() => setChosen(i)}
              className={cn(
                "notch-sm flex h-14 items-center justify-center border-2 text-lg font-bold transition-all duration-300 hover:-translate-y-1 md:h-20 md:text-2xl",
                done.includes(i)
                  ? "border-gold-500 bg-gold-500 text-navy-950"
                  : "border-white/25 hover:border-gold-500",
                i === day && "ring-2 ring-white ring-offset-4 ring-offset-navy-950"
              )}
            >
              {done.includes(i) ? <HiCheck /> : i + 1}
            </button>
          ))}
        </div>

        <div key={day} className="mt-9 animate-rise md:min-h-40">
          <h3 className="font-display text-2xl font-bold text-gold-500">
            Day {day + 1}: {item.title}
          </h3>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-white/90">{item.task}</p>
          <p className="mt-2 text-white/75">Read: {item.ref}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button onClick={toggle}>{isDone ? "Mark as not done" : "I did this"}</Button>
          {finished && (
            <>
              <Button href="/contact" variant="outline">
                Keep going with a mentor
              </Button>
              <button
                type="button"
                onClick={() => {
                  save([]);
                  setChosen(null);
                }}
                className="flex items-center gap-2 py-2 font-semibold hover:text-gold-500"
              >
                <HiOutlineRefresh /> Start again
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
