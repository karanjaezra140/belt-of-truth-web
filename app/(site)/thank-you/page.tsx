import type { Metadata } from "next";
import { PaymentStatus } from "@/components/checkout/PaymentStatus";
import { Button } from "@/components/ui/Button";
import { isReference } from "@/lib/orders";

export const metadata: Metadata = { title: "Your payment", robots: { index: false } };

type Props = { searchParams: Promise<{ reference?: string }> };

// Paystack sends card customers back here.
export default async function ThankYouPage({ searchParams }: Props) {
  const { reference } = await searchParams;
  return (
    <div className="px-5 py-20">
      {isReference(reference) ? (
        <PaymentStatus reference={reference} method="card" />
      ) : (
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-navy-950">No payment found</h1>
          <p className="mb-8 mt-4 text-gray-700">This link does not include a payment reference.</p>
          <Button href="/">Back to home</Button>
        </div>
      )}
    </div>
  );
}
