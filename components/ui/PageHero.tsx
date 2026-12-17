import type { ReactNode } from "react";
import { Photo } from "./Photo";

type PageHeroProps = {
  eyebrow?: string;
  title: string;
  description: string;
  photo?: string;
  children?: ReactNode;
};

export function PageHero({ eyebrow, title, description, photo, children }: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 px-5 py-20 text-white md:py-28">
      {photo && (
        <Photo
          src={photo}
          alt=""
          sizes="100vw"
          priority
          className="absolute inset-0 -z-10"
          imageClassName="object-[50%_20%] opacity-60"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-navy-950/65 to-navy-950/10" />
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl animate-rise border-l-4 border-gold-500 pl-6 md:pl-8">
          {eyebrow && (
            <p className="mb-3 text-sm font-semibold uppercase tracking-[3px] text-gold-500">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display text-4xl font-bold leading-tight md:text-6xl">{title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-white/85">{description}</p>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
    </section>
  );
}
