"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminButton } from "@/components/admin/AddItemForm";
import { runPool } from "@/lib/dsa/pool";
import { api, errorText } from "@/lib/utils";

type Props = {
  book: { id: string; title: string; slug: string; pages: number; state: "ready" | "old" | "empty" };
};

const PAGE_WIDTH = 1400;

async function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await encode("image/webp", 0.86);
  // Safari cannot write WebP and silently returns a much larger PNG instead.
  const image = webp?.type === "image/webp" ? webp : await encode("image/jpeg", 0.88);
  if (!image) throw new Error("This browser could not prepare the pages. Please use Chrome.");
  return image;
}

async function withRetries<T>(work: () => Promise<T>, tries = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (reason) {
      if (attempt >= tries) throw reason;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
}

/** Turns a PDF into page pictures on this computer and sends only those. */
export function BookUploader({ book }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  // Closing the tab halfway would leave the book unfinished.
  useEffect(() => {
    if (!progress) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [progress]);

  async function upload() {
    if (!file) return;
    setMessage(null);
    setProgress({ done: 0, total: 0 });
    let close: (() => Promise<void>) | undefined;
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      const task = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        cMapUrl: "/pdfjs/cmaps/",
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        wasmUrl: "/pdfjs/wasm/",
      });
      close = () => task.destroy();
      const pdf = await task.promise;
      const total = pdf.numPages;
      let done = 0;
      setProgress({ done, total });

      await runPool(Array.from({ length: total }, (_, i) => i + 1), 3, async (number) => {
        const page = await pdf.getPage(number);
        const scale = PAGE_WIDTH / page.getViewport({ scale: 1 }).width;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport, background: "#ffffff" }).promise;
        const image = await toBlob(canvas);
        page.cleanup();
        canvas.width = canvas.height = 0; // frees the memory straight away

        await withRetries(() => {
          const form = new FormData();
          form.set("page", String(number));
          form.set("image", image, `page-${number}`);
          return api(`/api/admin/books/${book.id}/pages`, { form });
        });
        setProgress({ done: ++done, total });
      });

      const { leftovers } = await api<{ leftovers: number }>(`/api/admin/books/${book.id}/pages`, {
        method: "PUT",
        json: { pages: total },
      });
      setMessage(
        leftovers
          ? {
              text: `The book is ready, but ${leftovers} old unprotected files could not be deleted. Remove them in Sanity.`,
              bad: true,
            }
          : { text: `Ready to read: ${total} pages.`, bad: false }
      );
      setFile(null);
      router.refresh();
    } catch (reason) {
      setMessage({
        text:
          reason instanceof Error && reason.name === "PasswordException"
            ? "This PDF has a password. Save a copy without one and try again."
            : reason instanceof Error && reason.name === "InvalidPDFException"
              ? "This file is not a valid PDF."
              : errorText(reason),
        bad: true,
      });
    } finally {
      setProgress(null);
      await close?.().catch(() => {});
    }
  }

  const state = {
    ready: { text: `Protected, ${book.pages} pages`, style: "bg-green-100 text-green-900" },
    old: { text: "Old format. Upload the PDF again to protect it.", style: "bg-red-100 text-red-900" },
    empty: { text: "No PDF yet, so it cannot be bought", style: "bg-amber-100 text-amber-950" },
  }[book.state];

  return (
    <div className="border-t border-gray-200 py-5 first:border-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-display text-lg font-bold text-navy-950">{book.title}</p>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${state.style}`}>{state.text}</span>
        {book.state !== "empty" && (
          <a
            href={`/library?book=${encodeURIComponent(book.slug)}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-navy-800 underline"
          >
            Preview
          </a>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          key={file ? "chosen" : "empty"}
          type="file"
          accept="application/pdf"
          aria-label={`PDF for ${book.title}`}
          disabled={progress !== null}
          onChange={(event) => event.target.files?.[0] && setFile(event.target.files[0])}
          className={file ? "hidden" : "max-w-full"}
        />
        {file && <span className="break-all">{file.name}</span>}
        <button type="button" disabled={!file || progress !== null} onClick={upload} className={adminButton}>
          {progress ? "Uploading" : "Upload PDF"}
        </button>
      </div>
      {progress && (
        <div className="mt-3 max-w-md">
          <progress value={progress.done} max={progress.total || 1} className="h-2 w-full accent-[var(--color-gold-600)]" />
          <p role="status" className="text-sm text-gray-700">
            {progress.total
              ? `Page ${progress.done} of ${progress.total}. Keep this tab open.`
              : "Reading the PDF"}
          </p>
        </div>
      )}
      {message && (
        <p role="status" className={`mt-3 font-semibold ${message.bad ? "text-red-700" : "text-green-800"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
