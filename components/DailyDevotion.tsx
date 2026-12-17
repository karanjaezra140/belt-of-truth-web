"use client";

import { useState, useSyncExternalStore } from "react";
import { HiOutlineShare } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { longDay, nairobiDate, shortDay } from "@/lib/dates";
import type { DevotionDays } from "@/lib/sanity/queries";
import { cn } from "@/lib/utils";

const neverChanges = () => () => {};

/** The day's scripture and devotion. `full` adds the prayer and earlier days. */
export function DailyDevotion({ today, days, full }: DevotionDays & { full?: boolean }) {
  // The page may have been cached yesterday, so the browser decides what today is.
  const clock = useSyncExternalStore(neverChanges, () => nairobiDate(Date.now()), () => today);
  const current = days.some((day) => day.date === clock) ? clock : today;
  const [chosen, setChosen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const date = chosen ?? current;
  const devotion = days.find((day) => day.date === date) ?? days[0];
  const past = days.filter((day) => day.date <= current).slice(-7);

  async function share() {
    const text = `${devotion.title}\n\n"${devotion.verse}" ${devotion.ref}\n\n${devotion.message}`;
    const url = `${location.origin}/devotion`;
    try {
      if (navigator.share) await navigator.share({ title: devotion.title, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n\n${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // The visitor closed the share sheet.
    }
  }

  return (
    <div data-reveal className="mx-auto max-w-4xl">
      {full && (
        <div role="group" aria-label="Choose a day" className="mb-12 grid grid-cols-4 gap-2 sm:grid-cols-7">
          {past.map((day) => (
            <button
              key={day.date}
              type="button"
              aria-pressed={day.date === date}
              onClick={() => setChosen(day.date)}
              className={cn(
                "notch-sm px-2 py-3 font-semibold transition-all duration-300",
                day.date === date
                  ? "bg-navy-800 text-white shadow-lg"
                  : "bg-white text-gray-700 hover:-translate-y-1 hover:bg-gold-500/20"
              )}
            >
              {day.date === current ? "Today" : shortDay(day.date)}
            </button>
          ))}
        </div>
      )}

      <article key={devotion.date} className="animate-rise text-center">
        <p className="font-semibold text-gold-700">Devotion for {longDay(devotion.date)}</p>
        <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-navy-950 md:text-[42px]">
          {devotion.title}
        </h2>
        <blockquote className="mt-7">
          <p className="font-display text-xl leading-relaxed text-navy-800 md:text-2xl">
            “{devotion.verse}”
          </p>
          <footer className="mt-3 font-semibold text-gray-700">{devotion.ref}</footer>
        </blockquote>
        <p className="mx-auto mt-7 max-w-2xl whitespace-pre-line text-left text-lg leading-relaxed text-gray-700">
          {devotion.message}
        </p>
        {full && devotion.prayer && (
          <div className="notch mx-auto mt-8 max-w-2xl bg-navy-950 p-7 text-left text-white md:p-9">
            <h3 className="font-display text-xl font-bold text-gold-500">Pray</h3>
            <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{devotion.prayer}</p>
          </div>
        )}
      </article>

      <div className="mt-9 flex flex-wrap justify-center gap-4">
        {!full && (
          <Button href="/devotion" variant="navy">
            Pray and see past days
          </Button>
        )}
        <button
          type="button"
          onClick={share}
          className="tab-shape flex items-center gap-2 bg-gold-500 px-6 py-3 font-semibold text-navy-950 transition-colors hover:bg-gold-400"
        >
          <HiOutlineShare /> {copied ? "Copied" : "Share"}
        </button>
      </div>
    </div>
  );
}