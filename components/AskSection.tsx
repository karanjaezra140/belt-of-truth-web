import { ContactForm } from "@/components/ContactForm";
import { Photo } from "@/components/ui/Photo";

/** Contact form that fades into a photo. */
export function AskSection({ photo, email }: { photo?: string; email?: string }) {
  return (
    <section id="message" className="px-5 py-16">
      <div
        data-reveal
        className="notch relative isolate mx-auto max-w-7xl overflow-hidden bg-white shadow-xl"
      >
        <Photo
          src={photo ?? "/images/school_visit.jpeg"}
          alt=""
          sizes="(min-width: 1024px) 50vw, 1px"
          className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 lg:block"
        />
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[51%] bg-gradient-to-r from-white via-white/30 via-40% to-transparent lg:block" />
        <div className="max-w-xl p-6 md:p-12">
          <h2 className="font-display text-3xl font-bold text-navy-950 md:text-[42px]">
            Questions? Ask!
          </h2>
          <p className="mb-7 mt-3 text-gray-700">
            Send us a message and we will get back to you
            {email ? (
              <>
                , or email{" "}
                <a href={`mailto:${email}`} className="font-bold text-navy-800 underline">
                  {email}
                </a>
              </>
            ) : null}
            .
          </p>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
