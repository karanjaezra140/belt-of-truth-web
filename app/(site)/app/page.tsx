import type { Metadata } from "next";
import Image from "next/image";
import { HiOutlineBookOpen, HiOutlineLockClosed, HiOutlineWifi } from "react-icons/hi";
import { InstallSteps } from "@/components/library/InstallSteps";
import { CTASection } from "@/components/ui/CTASection";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Install the Belt of Truth app and read your books without internet.",
};

const POINTS = [
  {
    icon: HiOutlineWifi,
    title: "Read without internet",
    text: "Save a book once, then read it at school, on a matatu or anywhere without data.",
  },
  {
    icon: HiOutlineBookOpen,
    title: "Pick up where you stopped",
    text: "Your page is remembered, with night reading and zoom for tired eyes.",
  },
  {
    icon: HiOutlineLockClosed,
    title: "Your own copy",
    text: "Each page carries your email. Books open inside the app and are not saved as files on your phone.",
  },
];

export default function AppPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy-800 px-5 py-20 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
          <div>
            <Image src="/icons/icon-192.png" alt="" width={88} height={88} className="notch-sm animate-float" unoptimized />
            <h1 className="mt-7 font-display text-4xl font-bold leading-tight md:text-6xl">
              Your books, even without internet
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">
              The Belt of Truth app is free. Install it, sign in with the email you used to buy
              your book, and download the book inside the app.
            </p>
          </div>
          <div className="notch bg-white p-8 text-gray-800 shadow-2xl">
            <h2 className="mb-6 font-display text-2xl font-bold text-navy-950">Install it</h2>
            <InstallSteps />
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-7 px-5 py-20 md:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, text }, i) => (
          <div key={title} data-reveal style={{ "--delay": `${i * 120}ms` } as React.CSSProperties}>
            <div className="glow-card notch group h-full bg-white p-8">
              <Icon className="text-5xl text-gold-600 transition-transform duration-500 group-hover:scale-110" />
              <h2 className="mt-5 font-display text-2xl font-bold text-navy-950">{title}</h2>
              <p className="mt-3 leading-relaxed text-gray-700">{text}</p>
            </div>
          </div>
        ))}
      </section>
      <CTASection
        title="Do not have a book yet?"
        description="Pay with M-Pesa and start reading in under a minute."
        buttonLabel="See our books"
        buttonHref="/resources"
        secondaryLabel="Open my library"
        secondaryHref="/library"
      />
    </>
  );
}
