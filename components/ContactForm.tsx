"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/checkout/PaymentFields";
import { Button } from "@/components/ui/Button";
import { CONTACT_INTERESTS } from "@/lib/site-config";
import { api, errorText, inputClasses } from "@/lib/utils";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    setError("");
    try {
      await api("/api/contact", { json: Object.fromEntries(new FormData(form)) });
      form.reset();
      setStatus("sent");
    } catch (problem) {
      setError(errorText(problem));
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Bots fill every field; people never see this one. */}
      <div className="hidden" aria-hidden="true">
        <input name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <Field label="Your name">
        <input name="name" required minLength={2} autoComplete="name" className={inputClasses} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" className={inputClasses} />
        </Field>
        <Field label="Phone (optional)">
          <input name="phone" type="tel" autoComplete="tel" className={inputClasses} />
        </Field>
      </div>
      <Field label="What is it about?">
        <select name="interest" defaultValue="" className={inputClasses}>
          <option value="">Choose one (optional)</option>
          {CONTACT_INTERESTS.map((interest) => (
            <option key={interest}>{interest}</option>
          ))}
        </select>
      </Field>
      <Field label="Your message">
        <textarea name="message" required minLength={10} rows={5} className={inputClasses} />
      </Field>
      <Button type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message"}
      </Button>
      {status === "sent" && (
        <p role="status" className="font-semibold text-green-800">
          Message sent. We will get back to you soon.
        </p>
      )}
      {error && (
        <p role="alert" className="font-semibold text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
