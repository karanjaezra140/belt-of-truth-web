"use client";

import { useState, type FormEvent } from "react";
import { api, errorText, inputClasses } from "@/lib/utils";

/** Sign in with the email address used to buy the book. */
export function SignIn({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (sent) {
        await api("/api/library/code", { method: "PUT", json: { email, code } });
        onDone();
      } else {
        await api("/api/library/code", { json: { email } });
        setSent(true);
      }
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="notch mx-auto w-full max-w-md bg-white p-8 shadow-xl">
      <h2 className="font-display text-3xl font-bold text-navy-950">Open your library</h2>
      <p className="mt-3 leading-relaxed text-gray-700">
        {sent
          ? `If ${email} has a book with us, a 6-digit code is on its way. Check spam too.`
          : "Enter the email address you used to buy your book. We will send you a code."}
      </p>
      <label className="mt-6 block font-semibold text-navy-950">
        {sent ? "Code" : "Email address"}
        {sent ? (
          <input
            key="code"
            autoFocus
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className={`${inputClasses} mt-2 text-center text-2xl font-bold tracking-[0.4em]`}
          />
        ) : (
          <input
            key="email"
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`${inputClasses} mt-2 font-normal`}
          />
        )}
      </label>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="notch-sm mt-6 w-full bg-gold-500 px-6 py-3.5 font-bold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60"
      >
        {busy ? "Please wait" : sent ? "Open my books" : "Send me a code"}
      </button>
      {sent && (
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setCode("");
            setError("");
          }}
          className="mt-4 w-full font-semibold text-navy-800 underline"
        >
          Use another email or send a new code
        </button>
      )}
    </form>
  );
}
