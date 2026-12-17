import type { Metadata } from "next";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { Photo } from "@/components/ui/Photo";
import { imageUrl } from "@/lib/sanity/image";
import { getSiteSettings, getTeam } from "@/lib/sanity/queries";
import { FOUNDER } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Our team",
  description: "The people who lead and serve at Belt of Truth Mentorship.",
};

export const revalidate = 60;

export default async function TeamPage() {
  const [team, settings] = await Promise.all([getTeam(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Our team"
        description="The people who lead and serve at Belt of Truth Mentorship."
        photo={imageUrl(settings.heroImages[4], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="px-5 py-20">
        <ul className="mx-auto grid max-w-7xl gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {team.map((member, i) => {
            // The founder's details already live in Site Settings.
            const isFounder = member.role === "Founder";
            const name = member.name ?? (isFounder ? settings.founderName : undefined);
            const photo =
              imageUrl(member.photo, 700, 800) ??
              (isFounder && !member.name
                ? imageUrl(settings.founderPhoto, 700, 800) ?? FOUNDER.photo
                : undefined);
            return (
              <li
                key={member._id}
                data-reveal
                style={{ "--delay": `${(i % 4) * 100}ms` } as React.CSSProperties}
              >
                <article className="glow-card notch group flex h-full flex-col bg-white">
                  <Photo
                    src={photo}
                    alt={name ?? member.role}
                    emoji={member.emoji}
                    sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="notch aspect-[7/8]"
                    imageClassName="object-top"
                  />
                  <div className="p-7">
                    <h2 className="font-display text-2xl font-bold leading-tight text-navy-950">
                      {name ?? member.role}
                    </h2>
                    <p className="mt-1.5 font-semibold text-gold-700">
                      {name ? member.role : "To be introduced soon"}
                    </p>
                    {member.bio && (
                      <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">{member.bio}</p>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </section>
      <CTASection
        title="Serve with us"
        description="We welcome mentors and volunteers who share our vision."
        buttonLabel="Volunteer"
        buttonHref="/contact"
      />
    </>
  );
}