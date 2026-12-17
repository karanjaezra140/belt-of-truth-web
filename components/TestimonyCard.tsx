import Link from "next/link";
import { Photo } from "@/components/ui/Photo";
import { imageUrl } from "@/lib/sanity/image";
import type { SanityTestimony } from "@/lib/sanity/types";

export function TestimonyCard({ testimony }: { testimony: SanityTestimony }) {
  return (
    <Link
      href={`/blog/${testimony.slug}`}
      data-reveal
      className="glow-card notch group flex flex-col bg-white"
    >
      <Photo
        src={imageUrl(testimony.coverImage, 800, 520)}
        alt=""
        sizes="(min-width: 1024px) 33vw, 100vw"
        className="aspect-[5/3.2]"
      />
      <div className="flex flex-1 flex-col p-7">
        {testimony.programTag && (
          <p className="mb-2 text-sm font-semibold text-gold-700">{testimony.programTag}</p>
        )}
        <h3 className="font-display text-xl font-bold text-navy-950 transition-colors group-hover:text-navy-800">
          {testimony.title}
        </h3>
        <p className="mt-3 line-clamp-3 flex-1 leading-relaxed text-gray-700">{testimony.excerpt}</p>
        <p className="mt-5 border-t border-gray-200 pt-4 text-sm font-semibold text-gray-600">
          {testimony.authorName}
        </p>
      </div>
    </Link>
  );
}
