import type { Metadata } from "next";
import { HiChevronDown } from "react-icons/hi";
import { BookCard } from "@/components/BookCard";
import { Button } from "@/components/ui/Button";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { Photo } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { toBookCard } from "@/lib/cards";
import { imageUrl } from "@/lib/sanity/image";
import { getBooks, getFreeResources, getSiteSettings } from "@/lib/sanity/queries";
import { FAQS } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Books & Resources",
  description:
    "Books you can read online or offline in our app, plus free guides to help you grow in truth, purity and purpose.",
};

export const revalidate = 60;

export default async function ResourcesPage() {
  const [books, resources, settings] = await Promise.all([
    getBooks(),
    getFreeResources(),
    getSiteSettings(),
  ]);

  return (
    <>
      <PageHero
        title="Books and resources"
        description="Pay with M-Pesa, read straight away, and keep reading without internet in our app."
        photo={imageUrl(settings.heroImages[3], 1920, 900) ?? "/images/school_visit.jpeg"}
      >
        <Button href="/library">Open my library</Button>
        <Button href="/app" variant="outline">
          Get the app
        </Button>
      </PageHero>

      <section id="books" className="px-5 py-20">
        <SectionHeading title="Our books" className="mb-12" />
        {books.length > 0 ? (
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[repeat(auto-fit,minmax(480px,1fr))]">
            {books.map((book) => (
              <div key={book._id} data-reveal className="mx-auto w-full max-w-3xl">
                <BookCard book={toBookCard(book)} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-lg text-gray-700">Our first book is on its way.</p>
        )}
      </section>

      <section className="bg-white px-5 py-20">
        <SectionHeading title="Free resources" className="mb-12" />
        <div className="mx-auto grid max-w-7xl gap-7 md:grid-cols-3">
          {resources.map((resource, i) => (
            <div
              key={resource._id}
              data-reveal
              style={{ "--delay": `${i * 100}ms` } as React.CSSProperties}
            >
              <article className="glow-card notch group flex h-full flex-col bg-[var(--background)]">
                <Photo
                  src={imageUrl(resource.image, 800, 560)}
                  alt=""
                  emoji={resource.emoji}
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="notch aspect-[10/7]"
                />
                <div className="flex flex-1 flex-col p-8">
                  <h3 className="font-display text-2xl font-bold text-navy-950">{resource.title}</h3>
                  <p className="mb-6 mt-3 leading-relaxed text-gray-700">{resource.description}</p>
                  {resource.link ? (
                    <a
                      href={resource.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto w-fit border-b-2 border-gold-500 font-bold text-navy-800 hover:text-gold-700"
                    >
                      Open for free
                    </a>
                  ) : (
                    <p className="mt-auto font-semibold text-gray-600">Coming soon</p>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 py-20">
        <SectionHeading title="Common questions" className="mb-10" />
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              data-reveal
              className="notch-sm group bg-white p-6 shadow-md transition-shadow open:shadow-xl [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex list-none items-center justify-between gap-4 text-lg font-bold text-navy-950">
                {faq.question}
                <HiChevronDown className="shrink-0 text-2xl text-gold-600 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-4 leading-relaxed text-gray-700">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <CTASection
        title="Need help with an order?"
        description="Send us your payment reference and we will sort it out."
        buttonLabel="Contact us"
        buttonHref="/contact"
      />
    </>
  );
}
