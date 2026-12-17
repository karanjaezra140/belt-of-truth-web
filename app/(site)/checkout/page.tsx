import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { isCardReady } from "@/lib/config";
import { getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const revalidate = 60;

export default async function CheckoutPage() {
  const { deliveryFeeKes } = await getSiteSettings();
  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <h1 className="mb-8 font-display text-4xl font-bold text-navy-950">Checkout</h1>
      <CheckoutForm deliveryFeeKes={deliveryFeeKes} cardReady={isCardReady} />
    </div>
  );
}
