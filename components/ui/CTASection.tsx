import { Button } from "./Button";

type CTASectionProps = {
  title: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
};

export function CTASection({
  title,
  description,
  buttonLabel,
  buttonHref,
  secondaryLabel,
  secondaryHref,
}: CTASectionProps) {
  return (
    <section className="px-5 py-16">
      <div
        data-reveal="zoom"
        className="glow-card notch mx-auto max-w-6xl bg-gradient-to-br from-navy-800 to-navy-950 px-6 py-16 text-center text-white md:py-20"
      >
        <h2 className="font-display text-3xl font-bold md:text-[42px]">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">{description}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Button href={buttonHref}>{buttonLabel}</Button>
          {secondaryLabel && secondaryHref && (
            <Button href={secondaryHref} variant="outline">
              {secondaryLabel}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
