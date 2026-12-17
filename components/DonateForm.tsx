"use client";

import { useState, type FormEvent } from "react";
import { emptyBuyer, Field, PaymentFields } from "@/components/checkout/PaymentFields";
import { PaymentStatus } from "@/components/checkout/PaymentStatus";
import { Button } from "@/components/ui/Button";
import { DONATION_PRESETS_KES } from "@/lib/site-config";
import { api, cn, errorText, formatKes, inputClasses } from "@/lib/utils";

export function DonateForm({ cardReady }: { cardReady: boolean }) {
  const [buyer, setBuyer] = useState(emptyBuyer);
  const [amount, setAmount] = useState<string>(String(DONATION_PRESETS_KES[1]));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ reference: string; authorizationUrl?: string }>("/api/checkout", {
        json: { type: "donation", ...buyer, amountKes: Number(amount) },
      });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      setReference(result.reference);
    } catch (problem) {
      setError(errorText(problem));
    }
    setBusy(false);
  }

  if (reference) {
    return (
      <PaymentStatus
        key={reference}
        reference={reference}
        method="mpesa"
        phone={buyer.phone}
        onRetry={() => setReference("")}
      />
    );
  }

  return (
    <form onSubmit={submit} className="notch mx-auto max-w-xl space-y-5 bg-white p-7 shadow-xl md:p-10">
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-800">Choose an amount (KES)</p>
        <div className="grid grid-cols-4 gap-2">
          {DONATION_PRESETS_KES.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={amount === String(preset)}
              onClick={() => setAmount(String(preset))}
              className={cn(
                "notch-sm border-2 py-3 font-bold transition-all hover:-translate-y-0.5",
                amount === String(preset)
                  ? "border-navy-800 bg-navy-800 text-white"
                  : "border-gray-300 text-gray-800 hover:border-navy-800"
              )}
            >
              {preset.toLocaleString("en-KE")}
            </button>
          ))}
        </div>
      </div>
      <Field label="Or enter another amount">
        <input
          required
          type="number"
          inputMode="numeric"
          min={1}
          max={250000}
          step={1}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className={inputClasses}
        />
      </Field>
      <PaymentFields buyer={buyer} onChange={setBuyer} cardReady={cardReady} />
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Please wait…" : `Give ${formatKes(Number(amount) || 0)}`}
      </Button>
      {error && (
        <p role="alert" className="font-semibold text-red-700">
          {error}
        </p>
      )}
      <p className="text-center text-sm text-gray-600">{cardReady ? "Pay safely with M-Pesa or card." : "Pay safely with M-Pesa."}</p>
    </form>
  );
}
