"use client";

import { useState, type FormEvent } from "react";
import { CartLines } from "@/components/cart/CartLines";
import { Button } from "@/components/ui/Button";
import { cartTotal, useCart } from "@/lib/cart";
import { api, errorText, formatKes, inputClasses } from "@/lib/utils";
import { emptyBuyer, Field, PaymentFields } from "./PaymentFields";
import { PaymentStatus } from "./PaymentStatus";

type Started = { reference: string; totalKes: number; authorizationUrl?: string };

type Props = { deliveryFeeKes: number; cardReady: boolean };

export function CheckoutForm({ deliveryFeeKes, cardReady }: Props) {
  const items = useCart();
  const [buyer, setBuyer] = useState(emptyBuyer);
  const [delivery, setDelivery] = useState({ town: "", address: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState<Started | null>(null);

  const hasBook = items.some((item) => item.kind === "book");
  const hasProduct = items.some((item) => item.kind === "product");
  const deliveryKes = hasProduct ? deliveryFeeKes : 0;
  const total = cartTotal(items) + deliveryKes;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<Started>("/api/checkout", {
        json: {
          type: "cart",
          ...buyer,
          items: items.map(({ kind, id, quantity, size, colour }) => ({
            kind,
            id,
            quantity,
            size,
            colour,
          })),
          delivery: hasProduct ? delivery : undefined,
        },
      });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return; // stay busy while the browser leaves the page
      }
      setStarted(result);
      window.scrollTo({ top: 0 });
    } catch (problem) {
      setError(errorText(problem));
    }
    setBusy(false);
  }

  if (started) {
    return (
      <PaymentStatus
        key={started.reference}
        reference={started.reference}
        method="mpesa"
        phone={buyer.phone}
        onRetry={() => setStarted(null)}
      />
    );
  }

  if (items.length === 0) {
    return (
      <div className="notch mx-auto max-w-xl bg-white p-12 text-center shadow-lg">
        <p className="text-lg text-gray-700">Your cart is empty.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button href="/resources">Browse books</Button>
          <Button href="/shop" variant="outlineNavy">
            Visit the shop
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[1fr_420px]">
      <div className="notch bg-white p-6 shadow-lg md:p-9">
        <h2 className="mb-5 font-display text-2xl font-bold text-navy-950">Your details</h2>
        <PaymentFields
          buyer={buyer}
          onChange={setBuyer}
          cardReady={cardReady}
          phoneRequired={hasProduct}
          emailHint={
            hasBook
              ? "Check this carefully: your book is sent here and watermarked with this address."
              : undefined
          }
        />
        {hasProduct && (
          <div className="mt-8 space-y-4 border-t border-gray-200 pt-6">
            <h2 className="font-display text-2xl font-bold text-navy-950">Delivery</h2>
            <Field label="Town or city">
              <input
                required
                autoComplete="address-level2"
                value={delivery.town}
                onChange={(e) => setDelivery({ ...delivery, town: e.target.value })}
                className={inputClasses}
              />
            </Field>
            <Field label="Address or pick-up point" hint="Estate, building, matatu stage or parcel office">
              <input
                required
                autoComplete="street-address"
                value={delivery.address}
                onChange={(e) => setDelivery({ ...delivery, address: e.target.value })}
                className={inputClasses}
              />
            </Field>
            <Field label="Notes (optional)">
              <input
                value={delivery.notes}
                onChange={(e) => setDelivery({ ...delivery, notes: e.target.value })}
                className={inputClasses}
              />
            </Field>
          </div>
        )}
      </div>

      <aside className="notch bg-white p-6 shadow-lg md:p-8 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl font-bold text-navy-950">Your order</h2>
        <CartLines items={items} />
        {hasProduct && (
          <p className="flex justify-between border-t border-gray-200 py-3 text-gray-700">
            <span>Delivery</span>
            <span>{deliveryKes ? formatKes(deliveryKes) : "Agreed by phone"}</span>
          </p>
        )}
        <p className="flex justify-between border-t-2 border-navy-800 py-4 text-xl font-bold text-navy-950">
          <span>Total</span>
          <span>{formatKes(total)}</span>
        </p>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Please wait…" : `Pay ${formatKes(total)}`}
        </Button>
        {error && (
          <p role="alert" className="mt-4 font-semibold text-red-700">
            {error}
          </p>
        )}
        <p className="mt-4 text-center text-sm text-gray-600">{cardReady ? "Pay safely with M-Pesa or card." : "Pay safely with M-Pesa."}</p>
      </aside>
    </form>
  );
}
