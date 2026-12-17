"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { api, errorText } from "@/lib/utils";

type Props = { label: string; hint?: string; url: string; field: string };

/** Chooses and uploads one photo in a single step. */
export function PhotoUploader({ label, hint, url, field }: Props) {
  const router = useRouter();
  const [state, setState] = useState<{ text: string; bad?: boolean; busy?: boolean } | null>(null);

  async function send(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setState({ text: "Uploading", busy: true });
    try {
      const form = new FormData();
      form.set(field, await shrinkPhoto(file));
      await api(url, { form });
      setState({ text: "Saved" });
      router.refresh();
    } catch (reason) {
      setState({ text: errorText(reason), bad: true });
    } finally {
      input.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-200 py-3 first:border-0">
      <span className="min-w-60 flex-1">
        <span className="block font-semibold text-navy-950">{label}</span>
        {hint && <span className="text-sm text-gray-600">{hint}</span>}
      </span>
      {state && (
        <span role="status" className={`font-semibold ${state.bad ? "text-red-700" : "text-green-800"}`}>
          {state.text}
        </span>
      )}
      <label className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 font-semibold text-navy-800 focus-within:ring-2 focus-within:ring-gold-500 hover:border-navy-800">
        Choose photo
        <input
          type="file"
          accept="image/*"
          disabled={state?.busy}
          onChange={(event) => void send(event.currentTarget)}
          className="sr-only"
        />
      </label>
    </div>
  );
}
