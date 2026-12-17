"use client";

import { useEffect, useState } from "react";
import { HiOutlineCheckCircle, HiOutlineDeviceMobile, HiOutlineXCircle } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { clearCart } from "@/lib/cart";
import { api, formatKes } from "@/lib/utils";

type Status = {
  status: "pending" | "paid" | "failed" | "review";
  kind: "cart" | "donation";
  totalKes: number;
  emailSent: boolean;
  hasProducts: boolean;
  books: { slug: string; title: string }[];
};

const PROMPT_SECONDS = 180; // how long M-Pesa keeps the PIN prompt open

type Props = {
  reference: string;
  method: "mpesa" | "card";
  phone?: string;
  onRetry?: () => void;
};

export function PaymentStatus({ reference, method, phone, onRetry }: Props) {
  const [order, setOrder] = useState<Status | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(PROMPT_SECONDS);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();

    async function check() {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSecondsLeft(Math.max(0, PROMPT_SECONDS - elapsed));
      const latest = await api<Status>(
        `/api/checkout/status?reference=${encodeURIComponent(reference)}`
      ).catch(() => null); // a dropped connection just means we ask again
      if (stopped) return;
      if (latest) setOrder(latest);
      if (latest?.status === "paid") {
        if (latest.kind === "cart") clearCart();
        return;
      }
      if (latest?.status === "failed" || latest?.status === "review") return;
      timer = setTimeout(check, elapsed < PROMPT_SECONDS ? 3000 : 15_000);
    }
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [reference]);

  const box = "notch mx-auto max-w-xl bg-white p-8 text-center shadow-xl md:p-12";

  if (order?.status === "paid") {
    return (
      <div className={box} role="status">
        <HiOutlineCheckCircle className="mx-auto animate-pop text-7xl text-green-700" />
        <h2 className="mt-4 font-display text-3xl font-bold text-navy-950">Thank you!</h2>
        <p className="mt-3 text-gray-700">We have received {formatKes(order.totalKes)}.</p>
        {order.books.length > 0 && (
          <>
            <p className="mt-2 text-gray-700">
              {order.emailSent
                ? "Your watermarked copy has also been sent to your email."
                : "Your book is ready below. The email may take a little longer."}
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              {order.books.map((book) => (
                <Button key={book.slug} href={`/library?book=${encodeURIComponent(book.slug)}`}>
                  Read {book.title}
                </Button>
              ))}
              <Button href="/app" variant="outlineNavy">
                Get the app to read offline
              </Button>
            </div>
          </>
        )}
        {order.hasProducts && (
          <p className="mt-5 text-gray-700">
            We will contact you to arrange delivery of your Belt of Truth items.
          </p>
        )}
        {order.kind === "donation" && (
          <p className="mt-2 text-gray-700">Your gift helps us reach more young people.</p>
        )}
        <Reference value={reference} />
      </div>
    );
  }

  if (order?.status === "failed" || order?.status === "review") {
    return (
      <div className={box} role="alert">
        <HiOutlineXCircle className="mx-auto text-7xl text-red-700" />
        <h2 className="mt-4 font-display text-3xl font-bold text-navy-950">
          {order.status === "failed" ? "Payment not completed" : "We need to check this payment"}
        </h2>
        <p className="mt-3 text-gray-700">
          {order.status === "failed"
            ? "The request was cancelled, timed out, or there was not enough balance. You have not been charged."
            : "The amount received does not match the order. Please contact us with the reference below."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {order.status === "failed" && onRetry && <Button onClick={onRetry}>Try again</Button>}
          <Button href="/contact" variant="outlineNavy">
            Contact us
          </Button>
        </div>
        <Reference value={reference} />
      </div>
    );
  }

  const expired = secondsLeft === 0;
  return (
    <div className={box} role="status">
      <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-gold-500/30 motion-safe:animate-ping" />
        <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-navy-800 text-gold-500">
          <HiOutlineDeviceMobile className="text-5xl" />
        </span>
      </div>
      {method === "mpesa" && !expired ? (
        <>
          <h2 className="mt-6 font-display text-3xl font-bold text-navy-950">Check your phone</h2>
          <p className="mt-3 text-gray-700">
            We sent an M-Pesa request to <strong>{phone}</strong>. Enter your M-Pesa PIN to finish.
          </p>
          <div className="mx-auto mt-6 h-2 max-w-xs overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full bg-gold-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${(secondsLeft / PROMPT_SECONDS) * 100}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-gray-600">Please keep this page open.</p>
        </>
      ) : (
        <>
          <h2 className="mt-6 font-display text-3xl font-bold text-navy-950">
            Confirming your payment
          </h2>
          <p className="mt-3 text-gray-700">
            {expired
              ? "This is taking longer than usual. If M-Pesa or your bank has charged you, your order will complete by itself and we will email you. If not, you can try again."
              : "This usually takes a few seconds."}
          </p>
          {expired && onRetry && (
            <Button onClick={onRetry} className="mt-6">
              I was not charged, try again
            </Button>
          )}
        </>
      )}
      <Reference value={reference} />
    </div>
  );
}

const Reference = ({ value }: { value: string }) => (
  <p className="mt-7 text-sm text-gray-600">
    Reference: <span className="font-mono">{value}</span>
  </p>
);
