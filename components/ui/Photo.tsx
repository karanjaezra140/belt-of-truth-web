"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { cn } from "@/lib/utils";

// Sanity's own CDN resizes the picture, so photo traffic never touches our
// server. Keeps the crop chosen by imageUrl() at every size.
function sanityLoader({ src, width }: ImageLoaderProps): string {
  const url = new URL(src);
  const w = Number(url.searchParams.get("w")) || width;
  const h = Number(url.searchParams.get("h")) || width;
  const size = Math.min(width, 2000);
  url.searchParams.set("w", String(size));
  url.searchParams.set("h", String(Math.round((size * h) / w)));
  url.searchParams.set("q", "75");
  return url.href;
}

type PhotoProps = {
  src?: string;
  alt: string;
  /** Shown on a branded background until a real photo is added. */
  emoji?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
};

/** Fills its box. The wrapper needs a size (an aspect ratio or a height). */
export function Photo({ src, alt, emoji, sizes, priority, className, imageClassName }: PhotoProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loader={src.startsWith("https://cdn.sanity.io/") ? sanityLoader : undefined}
          unoptimized={src.startsWith("data:")}
          className={cn(
            "object-cover transition-transform duration-700 ease-out group-hover:scale-110",
            imageClassName
          )}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy-800 to-navy-950"
        >
          <span
            aria-hidden
            className="text-6xl text-gold-500 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-125"
          >
            {emoji ?? "✦"}
          </span>
        </div>
      )}
    </div>
  );
}
