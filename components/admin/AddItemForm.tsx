"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { api, errorText } from "@/lib/utils";

export const adminInput =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal focus:border-navy-800 focus:outline-none";
export const adminButton =
  "rounded-lg bg-navy-800 px-5 py-2.5 font-bold text-white transition-colors hover:bg-navy-950 disabled:opacity-50";

type Props = { kind: "book" | "product"; categories?: string[] };

/** Adds a book or a shop product. */
export function AddItemForm({ kind, categories = [] }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const isBook = kind === "book";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    try {
      const data = new FormData(form);
      const field = isBook ? "cover" : "photo";
      const photo = data.get(field);
      if (photo instanceof File) data.set(field, await shrinkPhoto(photo));
      await api(isBook ? "/api/admin/books" : "/api/admin/products", { form: data });
      form.reset();
      setMessage({
        text: isBook ? "Book added. Now upload its PDF below." : "Product added to the shop.",
        bad: false,
      });
      router.refresh();
    } catch (reason) {
      setMessage({ text: errorText(reason), bad: true });
    } finally {
      setBusy(false);
    }
  }

  const label = "block font-semibold text-navy-950";
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className={label}>
        {isBook ? "Title" : "Product name"}
        <input name="title" required maxLength={120} className={adminInput} />
      </label>
      <label className={label}>
        Price (KSh)
        <input name="priceKes" type="number" min={1} step={1} required className={adminInput} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        Description
        <textarea name="description" rows={3} required maxLength={2000} className={adminInput} />
      </label>
      {!isBook && (
        <>
          <label className={label}>
            Category
            <select name="category" className={adminInput}>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className={label}>
            Sizes (optional)
            <input name="sizes" placeholder="S, M, L, XL" className={adminInput} />
          </label>
          <label className={label}>
            Colours (optional)
            <input name="colours" placeholder="Navy, White" className={adminInput} />
          </label>
        </>
      )}
      <label className={label}>
        {isBook ? "Cover photo" : "Photo"}
        <input name={isBook ? "cover" : "photo"} type="file" accept="image/*" required className={adminInput} />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={busy} className={adminButton}>
          {busy ? "Saving" : isBook ? "Add book" : "Add product"}
        </button>
        {message && (
          <p role="status" className={message.bad ? "font-semibold text-red-700" : "font-semibold text-green-800"}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
