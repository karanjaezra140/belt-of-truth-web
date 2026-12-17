import { SOCIAL_ICONS } from "@/lib/social-icons";
import { SOCIAL_LINKS } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function SocialLinks({
  whatsappNumber,
  className,
}: {
  whatsappNumber?: string;
  className?: string;
}) {
  const links: { label: string; href: string; icon: keyof typeof SOCIAL_ICONS }[] = [
    ...SOCIAL_LINKS,
    ...(whatsappNumber
      ? [{ label: "WhatsApp", href: `https://wa.me/${whatsappNumber}`, icon: "whatsapp" as const }]
      : []),
  ];
  return (
    <div className={cn("flex flex-wrap gap-2.5", className)}>
      {links.map((social) => {
        const Icon = SOCIAL_ICONS[social.icon];
        return (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={social.label}
            title={social.label}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-current text-lg transition-all duration-300 hover:-translate-y-1 hover:border-gold-500 hover:bg-gold-500 hover:text-navy-950"
          >
            <Icon />
          </a>
        );
      })}
    </div>
  );
}
