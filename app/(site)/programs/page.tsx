import type { Metadata } from "next";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { Photo } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { imageUrl } from "@/lib/sanity/image";
import { getPrograms, getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Programs",
  description:
    "School and campus missions, church youth mentorship, community outreach, habit transformation, and one-on-one mentorship.",
};

export const revalidate = 60;

export default async function ProgramsPage() {
  const [programs, settings] = await Promise.all([getPrograms(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Our programs"
        description="Walking with young people toward purpose, discipline and Christ-centred living."
        photo={imageUrl(settings.heroImages[2], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="px-5 py-20">
        <SectionHeading title="Find your place" />
        <div className="mx-auto mt-12 grid max-w-7xl gap-7 md:grid-cols-2 lg:grid-cols-3">
          {programs.map((program, i) => (
            <div
              key={program._id}
              data-reveal
              style={{ "--delay": `${(i % 3) * 100}ms` } as React.CSSProperties}
            >
              <article className="glow-card notch group flex h-full flex-col bg-white">
                <Photo
                  src={imageUrl(program.image, 800, 560)}
                  alt=""
                  emoji={program.emoji}
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="notch aspect-[10/7]"
                />
                <div className="p-8">
                  <h3 className="font-display text-2xl font-bold text-navy-950">{program.title}</h3>
                  <p className="mt-3 leading-relaxed text-gray-700">{program.description}</p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>
      <CTASection
        title="Ready to get involved?"
        description="Tell us who you are and we will connect you to the right program."
        buttonLabel="Join a program"
        buttonHref="/contact"
      />
    </>
  );
}
