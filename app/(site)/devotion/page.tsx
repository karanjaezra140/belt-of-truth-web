import type { Metadata } from "next";
import { DailyDevotion } from "@/components/DailyDevotion";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { imageUrl } from "@/lib/sanity/image";
import { getDevotions, getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Daily devotion",
  description: "A scripture, a short devotion and a prayer for every day.",
};

export const revalidate = 60;

export default async function DevotionPage() {
  // Nine days back, so seven are still on show if this copy is a little old.
  const [devotions, settings] = await Promise.all([getDevotions(9), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Daily devotion"
        description="A scripture, a short devotion and a prayer. New every day."
        photo={imageUrl(settings.heroImages[3], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="px-5 py-16">
        <DailyDevotion {...devotions} full />
      </section>
      <CTASection
        title="Would you like someone to pray with you?"
        description="Send us a message. A mentor will be glad to hear from you."
        buttonLabel="Talk to a mentor"
        buttonHref="/contact"
      />
    </>
  );
}