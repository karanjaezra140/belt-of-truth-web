import type { Metadata } from "next";
import { FaWhatsapp } from "react-icons/fa";
import { ShopGrid } from "@/components/shop/ShopGrid";
import { Button } from "@/components/ui/Button";
import { CTASection } from "@/components/ui/CTASection";
import { PageHero } from "@/components/ui/PageHero";
import { toShopItem } from "@/lib/cards";
import { imageUrl } from "@/lib/sanity/image";
import { getProducts, getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Shop",
  description: "Belt of Truth branded products. Pay with M-Pesa and wear the message.",
};

export const revalidate = 60;

export default async function ShopPage() {
  const [products, settings] = await Promise.all([getProducts(), getSiteSettings()]);

  return (
    <>
      <PageHero
        title="Wear the truth"
        description="Belt of Truth branded products. Every purchase supports our work with young people."
        photo={imageUrl(settings.heroImages[4], 1920, 900) ?? "/images/school_visit.jpeg"}
      />
      <section className="mx-auto max-w-7xl px-5 py-16">
        {products.length > 0 ? (
          <ShopGrid items={products.map(toShopItem)} />
        ) : (
          <div className="notch mx-auto max-w-2xl bg-white p-12 text-center shadow-lg">
            <h2 className="font-display text-3xl font-bold text-navy-950">
              Our first collection is coming
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-gray-700">
              We are preparing Belt of Truth branded products. Tell us what you would like to wear
              or carry and we will let you know when it is ready.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {settings.whatsappNumber && (
                <Button href={`https://wa.me/${settings.whatsappNumber}`} hideIcon>
                  <FaWhatsapp className="text-xl" /> Ask on WhatsApp
                </Button>
              )}
              <Button href="/contact" variant="navy">
                Send us a message
              </Button>
            </div>
          </div>
        )}
      </section>
      <CTASection
        title="Ordering for a school or church?"
        description="Talk to us about larger quantities for your group, camp or event."
        buttonLabel="Contact us"
        buttonHref="/contact"
      />
    </>
  );
}
