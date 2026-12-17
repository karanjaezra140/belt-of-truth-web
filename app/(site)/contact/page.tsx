import type { Metadata } from "next";
import { AskSection } from "@/components/AskSection";
import { SocialLinks } from "@/components/SocialLinks";
import { PageHero } from "@/components/ui/PageHero";
import { imageUrl } from "@/lib/sanity/image";
import { getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Join a program, volunteer as a mentor, invite us to your school, or ask a question.",
};

export const revalidate = 60;

export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHero
        title="We would love to hear from you"
        description="Students, parents, schools, churches and volunteers are all welcome."
        photo={imageUrl(settings.contactHeroPhoto, 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <AskSection photo={imageUrl(settings.heroImages[0], 1000, 1000)} email={settings.contactEmail} />
      <section className="px-5 pb-20 text-center text-navy-800">
        <h2 className="mb-5 font-display text-2xl font-bold text-navy-950">Follow our journey</h2>
        <SocialLinks whatsappNumber={settings.whatsappNumber} className="justify-center" />
      </section>
    </>
  );
}
