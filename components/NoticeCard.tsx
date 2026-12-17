import Link from "next/link";
import { Photo } from "@/components/ui/Photo";
import { fullDate } from "@/lib/dates";
import type { Notice } from "@/lib/notices";
import { imageUrl, type ImageRef } from "@/lib/sanity/image";

export function NoticeCard({ notice }: { notice: Notice<ImageRef> }) {
  return (
    <article
      id={notice._id}
      data-reveal
      className="glow-card notch group grid scroll-mt-28 bg-white sm:grid-cols-[220px_1fr]"
    >
      <Photo
        src={imageUrl(notice.image, 600, 600)}
        alt=""
        emoji={notice.emoji || "📣"}
        sizes="(min-width: 640px) 220px, 100vw"
        className="min-h-44"
      />
      <div className="p-7">
        <time dateTime={notice.publishedAt} className="text-sm font-semibold text-gold-700">
          {fullDate(notice.publishedAt)}
        </time>
        <h3 className="mt-1 font-display text-2xl font-bold text-navy-950">{notice.title}</h3>
        <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">{notice.message}</p>
        {notice.link && (
          <Link
            href={notice.link}
            className="mt-4 inline-block font-bold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700"
          >
            {notice.linkLabel || "Read more"}
          </Link>
        )}
      </div>
    </article>
  );
}