"use client";

import { useEffect, useState } from "react";
import { HiChevronLeft, HiChevronRight, HiPause, HiPlay } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { cn } from "@/lib/utils";

const MESSAGES = [
  {
    title: ["Raising a generation", "rooted in truth"],
    text: "Empowering young people across Kenya to overcome destructive habits, find their voice, and live impactful, God-centred lives.",
    button: { label: "Join the movement", href: "/contact" },
  },
  {
    title: ["Meeting youth", "where they are"],
    text: "In schools, churches and communities, we walk alongside young people through mentorship, discipleship and honest accountability.",
    button: { label: "See our programs", href: "/programs" },
  },
  {
    title: ["Breaking habits,", "building purpose"],
    text: "Biblical guidance and practical support for mental health, purity, substance abuse and social media pressure.",
    button: { label: "Take the 7-day challenge", href: "#challenge" },
  },
  {
    title: ["Stand firm with the", "belt of truth"],
    text: "Read our books anywhere, even without internet, and wear the message with Belt of Truth products.",
    button: { label: "Visit the shop", href: "/shop" },
  },
];

export function HeroSlider({ photos }: { photos: string[] }) {
  const [current, setCurrent] = useState(0);
  // Photos are loaded one ahead of time instead of all at once.
  const [loaded, setLoaded] = useState(1);
  const [paused, setPaused] = useState(false);
  const count = Math.max(photos.length, MESSAGES.length);
  const message = MESSAGES[current % MESSAGES.length];

  function show(index: number) {
    const next = (index + count) % count;
    setCurrent(next);
    setLoaded((n) => Math.max(n, next + 2));
  }

  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setCurrent((i) => (i + 1) % count);
      setLoaded((n) => Math.min(photos.length, n + 1));
    }, 6500);
    return () => clearInterval(timer);
  }, [current, paused, count, photos.length]);

  const arrow =
    "flex h-12 w-12 items-center justify-center rounded-full border border-white/50 text-xl text-white transition-colors hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Belt of Truth highlights"
      className="relative isolate flex min-h-[calc(100svh-76px)] items-center overflow-hidden bg-navy-950"
    >
      {photos.slice(0, Math.max(loaded + 1, 1)).map((photo, i) => {
        const active = i === current % photos.length;
        return (
          <div
            key={photo}
            aria-hidden={!active}
            className={cn(
              "absolute inset-0 -z-10 transition-opacity duration-1000",
              active ? "opacity-100" : "opacity-0"
            )}
          >
            <Photo
              src={photo}
              alt=""
              sizes="100vw"
              priority={i === 0}
              className={cn("absolute inset-0", active && "animate-ken-burns")}
            />
          </div>
        );
      })}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/90 via-navy-950/60 to-navy-950/10" />

      <div className="mx-auto w-full max-w-7xl px-5 pb-32 pt-16 md:px-8">
        <div key={current} aria-live="polite" className="max-w-2xl text-white">
          <h1 className="animate-rise font-display text-[42px] font-bold leading-[1.08] md:text-7xl">
            {message.title[0]}
            <span className="block text-gold-500">{message.title[1]}</span>
          </h1>
          <p className="mt-6 max-w-xl animate-rise text-lg leading-relaxed text-white/90 [animation-delay:150ms] md:text-xl">
            {message.text}
          </p>
          <div className="mt-9 flex animate-rise flex-wrap gap-4 [animation-delay:300ms]">
            <Button href={message.button.href}>{message.button.label}</Button>
            <Button href="/resources" variant="outline">
              Get a book
            </Button>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-7">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 md:px-8">
          <button type="button" aria-label="Previous slide" onClick={() => show(current - 1)} className={arrow}>
            <HiChevronLeft />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => show(current + 1)} className={arrow}>
            <HiChevronRight />
          </button>
          <button
            type="button"
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setPaused((p) => !p)}
            className={arrow}
          >
            {paused ? <HiPlay /> : <HiPause />}
          </button>
          <p className="ml-2 font-semibold text-white">
            {current + 1} / {count}
          </p>
        </div>
      </div>
    </section>
  );
}
