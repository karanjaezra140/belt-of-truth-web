import type { Metadata } from "next";
import { PortableText } from "next-sanity";
import { Button } from "@/components/ui/Button";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { Photo } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { imageUrl } from "@/lib/sanity/image";
import { getCoreValues, getSiteSettings } from "@/lib/sanity/queries";
import { FOUNDER } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "About",
  description:
    "Who we are: a Christ-centred mentorship movement helping Kenyan youth overcome destructive habits through accountability and biblical truth.",
};

export const revalidate = 60;

export default async function AboutPage() {
  const [coreValues, settings] = await Promise.all([getCoreValues(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="About us"
        description="We help young people overcome destructive habits and live purposeful, Christ-centred lives through mentorship, accountability and biblical truth."
        photo={imageUrl(settings.heroImages[1], 1920, 900) ?? "/images/school_visit.jpeg"}
      />

      <section className="px-5 py-20">
        <SectionHeading title="Our core values" />
        <div className="mx-auto mt-12 grid max-w-7xl gap-6 md:grid-cols-2 lg:grid-cols-3">
          {coreValues.map((value, i) => (
            <div
              key={value._id}
              data-reveal
              style={{ "--delay": `${(i % 3) * 100}ms` } as React.CSSProperties}
            >
              <div className="glow-card notch group h-full border-l-4 border-navy-800 bg-white p-8 hover:border-gold-500">
                <h3 className="font-display text-2xl font-bold text-navy-950">{value.title}</h3>
                <p className="mt-3 leading-relaxed text-gray-700">{value.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white px-5 py-20">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-[400px_1fr]">
          <div data-reveal="left" className="relative lg:sticky lg:top-28">
            <div className="dotted absolute -left-5 -top-5 h-40 w-40" />
            <Photo
              src={imageUrl(settings.founderPhoto, 800, 960) ?? FOUNDER.photo}
              alt={`${settings.founderName}, founder of Belt of Truth Mentorship`}
              sizes="(min-width: 1024px) 400px, 100vw"
              className="notch group aspect-[5/6] shadow-2xl"
              imageClassName="object-top"
            />
          </div>
          <div data-reveal="right">
            <p className="text-sm font-semibold uppercase tracking-[2.5px] text-gold-700">Our founder</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-navy-950 md:text-[42px]">
              {settings.founderName}
            </h2>
            <div className="mt-6 space-y-5 text-lg leading-relaxed text-gray-700">
              {settings.founderBio?.length ? (
                <PortableText value={settings.founderBio} />
              ) : (
                FOUNDER.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
              )}
            </div>
            <Button href="/team" variant="navy" className="mt-8">
              Meet the whole team
            </Button>
          </div>
        </div>
      </section>

      <CTASection
        title="Want to partner with us?"
        description="We welcome mentors, volunteers, schools, churches and organisations who share our vision."
        buttonLabel="Get in touch"
        buttonHref="/contact"
      />
    </>
  );
}
