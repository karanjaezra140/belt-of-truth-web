"use client";

import { cn, inputClasses } from "@/lib/utils";

export type Method = "mpesa" | "card";
export type Buyer = { name: string; email: string; phone: string; method: Method };

export const emptyBuyer: Buyer = { name: "", email: "", phone: "", method: "mpesa" };

type Props = {
  buyer: Buyer;
  onChange: (buyer: Buyer) => void;
  cardReady: boolean;
  /** Physical products need a phone number even when paying by card. */
  phoneRequired?: boolean;
  emailHint?: string;
};

export function PaymentFields({ buyer, onChange, cardReady, phoneRequired, emailHint }: Props) {
  const set = (field: keyof Buyer) => (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...buyer, [field]: event.target.value });
  const needsPhone = buyer.method === "mpesa" || phoneRequired;

  return (
    <div className="space-y-4">
      <Field label="Full name">
        <input
          required
          minLength={2}
          autoComplete="name"
          value={buyer.name}
          onChange={set("name")}
          className={inputClasses}
        />
      </Field>
      <Field label="Email" hint={emailHint}>
        <input
          required
          type="email"
          autoComplete="email"
          value={buyer.email}
          onChange={set("email")}
          className={inputClasses}
        />
      </Field>
      {cardReady && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-gray-800">Pay with</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["mpesa", "card"] as const).map((method) => (
              <label
                key={method}
                className={cn(
                  "notch-sm cursor-pointer border-2 px-4 py-3 text-center font-bold transition-colors has-focus-visible:ring-4 has-focus-visible:ring-gold-500",
                  buyer.method === method
                    ? "border-navy-800 bg-navy-800 text-white"
                    : "border-gray-300 bg-white text-gray-800 hover:border-navy-800"
                )}
              >
                <input
                  type="radio"
                  name="method"
                  className="sr-only"
                  checked={buyer.method === method}
                  onChange={() => onChange({ ...buyer, method })}
                />
                {method === "mpesa" ? "M-Pesa" : "Card"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {needsPhone && (
        <Field
          label={buyer.method === "mpesa" ? "M-Pesa phone number" : "Phone number"}
          hint={
            buyer.method === "mpesa"
              ? "A payment request will pop up on this phone. You only enter your PIN there, never here."
              : undefined
          }
        >
          <input
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0712 345 678"
            value={buyer.phone}
            onChange={set("phone")}
            className={inputClasses}
          />
        </Field>
      )}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-gray-800">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-gray-600">{hint}</span>}
    </label>
  );
}
