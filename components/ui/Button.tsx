import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { HiOutlineArrowCircleRight } from "react-icons/hi";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-gold-500 text-navy-950 [--sweep:var(--color-gold-400)]",
  navy: "bg-navy-800 text-white hover:text-navy-950 [--sweep:var(--color-gold-500)]",
  outline:
    "border border-white/50 text-white hover:border-gold-500 hover:text-navy-950 [--sweep:var(--color-gold-500)]",
  outlineNavy:
    "border-2 border-navy-800 text-navy-800 hover:text-white [--sweep:var(--color-navy-800)]",
} as const;

type BaseProps = {
  variant?: keyof typeof VARIANTS;
  className?: string;
  hideIcon?: boolean;
  children?: ReactNode;
};

type Props = BaseProps &
  (
    | ({ href: string } & Omit<ComponentPropsWithoutRef<typeof Link>, "href">)
    | ({ href?: undefined } & ComponentPropsWithoutRef<"button">)
  );

export function Button({ variant = "primary", className, hideIcon, children, ...props }: Props) {
  const classes = cn(
    "sweep tab-shape group/btn inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-bold uppercase tracking-wide transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    className
  );
  const content = (
    <>
      {!hideIcon && (
        <HiOutlineArrowCircleRight className="shrink-0 text-xl transition-transform duration-300 group-hover/btn:translate-x-1" />
      )}
      {children}
    </>
  );

  if (props.href !== undefined) {
    return (
      <Link {...props} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" {...props} className={classes}>
      {content}
    </button>
  );
}
