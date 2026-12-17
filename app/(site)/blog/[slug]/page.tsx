import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortableText } from "next-sanity";
import { CTASection } from "@/components/ui/CTASection";
import { Photo } from "@/components/ui/Photo";
import { imageUrl } from "@/lib/sanity/image";
import { getTestimonies, getTestimonyBySlug } from "@/lib/sanity/queries";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getTestimonies()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const testimony = await getTestimonyBySlug((await params).slug);
  return testimony ? { title: testimony.title, description: testimony.excerpt } : {};
}

export default async function TestimonyPage({ params }: Props) {
  const testimony = await getTestimonyBySlug((await params).slug);
  if (!testimony) notFound();
  const photo = imageUrl(testimony.coverImage, 1400, 780);

  return (
    <>
      <article className="mx-auto max-w-3xl px-5 py-16">
        <Link href="/blog" className="font-semibold text-navy-800 hover:underline">
          ← All stories
        </Link>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight text-navy-950 md:text-5xl">
          {testimony.title}
        </h1>
        <p className="mt-4 text-gray-600">
          {[testimony.authorName, testimony.programTag].filter(Boolean).join(" · ")}
        </p>
        {photo && (
          <Photo
            src={photo}
            alt=""
            sizes="(min-width: 768px) 768px, 100vw"
            priority
            className="notch mt-8 aspect-[16/9]"
          />
        )}
        <p className="mt-8 border-l-4 border-gold-500 pl-6 font-display text-xl italic leading-relaxed text-navy-950">
          {testimony.excerpt}
        </p>
        {testimony.body && testimony.body.length > 0 && (
          <div className="prose prose-lg mt-8 max-w-none prose-headings:font-display prose-headings:text-navy-950 prose-a:text-navy-800">
            <PortableText value={testimony.body} />
          </div>
        )}
      </article>
      <CTASection
        title="Have a story to share?"
        description="If Belt of Truth has been part of your journey, we would love to hear about it."
        buttonLabel="Share your story"
        buttonHref="/contact"
      />
    </>
  );
}
