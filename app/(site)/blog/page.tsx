import type { Metadata } from "next";
import { TestimonyCard } from "@/components/TestimonyCard";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { imageUrl } from "@/lib/sanity/image";
import { getSiteSettings, getTestimonies } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Stories",
  description: "Real stories from young people who have walked through our mentorship programs.",
};

export const revalidate = 60;

export default async function BlogPage() {
  const [testimonies, settings] = await Promise.all([getTestimonies(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Stories"
        description="From young people whose lives are being changed."
        photo={imageUrl(settings.heroImages[6], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="mx-auto max-w-7xl px-5 py-20">
        {testimonies.length > 0 ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {testimonies.map((testimony) => (
              <TestimonyCard key={testimony._id} testimony={testimony} />
            ))}
          </div>
        ) : (
          <p className="text-center text-lg text-gray-700">
            We are gathering stories now. Yours could be the first.
          </p>
        )}
      </section>
      <CTASection
        title="Have a story to share?"
        description="If Belt of Truth has been part of your journey, we would love to hear about it."
        buttonLabel="Share your story"
        buttonHref="/contact"
      />
    </>
  );
}
