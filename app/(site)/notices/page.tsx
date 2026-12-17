import type { Metadata } from "next";
import { NoticeCard } from "@/components/NoticeCard";
import { PageHero } from "@/components/ui/PageHero";
import { imageUrl } from "@/lib/sanity/image";
import { getNotices, getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Notifications",
  description: "The latest news and events from Belt of Truth Mentorship.",
};

export const revalidate = 60;

export default async function NoticesPage() {
  const [notices, settings] = await Promise.all([getNotices(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Notifications"
        description="The latest news and events from Belt of Truth Mentorship."
        photo={imageUrl(settings.heroImages[5], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="mx-auto w-full max-w-4xl space-y-7 px-5 py-20">
        {notices.map((notice) => (
          <NoticeCard key={notice._id} notice={notice} />
        ))}
        {notices.length === 0 && (
          <p className="text-center text-lg text-gray-700">Nothing new right now. Please check again soon.</p>
        )}
      </section>
    </>
  );
}