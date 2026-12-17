import type { Metadata } from "next";
import { DonateForm } from "@/components/DonateForm";
import { PageHero } from "@/components/ui/PageHero";
import { isCardReady } from "@/lib/config";
import { imageUrl } from "@/lib/sanity/image";
import { getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Donate",
  description:
    "Support mentorship for young people across Kenya. Give securely with M-Pesa.",
};

export const revalidate = 60;

export default async function DonatePage() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHero
        title="Support the movement"
        description="Your gift helps us reach more schools, churches and communities with mentorship that changes lives."
        photo={imageUrl(settings.heroImages[5], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="px-5 py-16">
        <DonateForm cardReady={isCardReady} />
      </section>
    </>
  );
}
