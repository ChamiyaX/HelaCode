import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { contactInquiryPath } from "@/lib/inquiry";
import { formatPackagePrice } from "@/lib/packages";
import type { WebsitePackage } from "@/types/content";
import { cn } from "@/lib/cn";

type PackageCardProps = {
  pkg: WebsitePackage;
  className?: string;
};

export function PackageCard({ pkg, className }: PackageCardProps) {
  const features = pkg.features.filter((item) => item.trim()).slice(0, 6);
  const highlighted = pkg.recommended;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border bg-[#1D181C]/80 p-6 sm:p-7",
        "transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:-translate-y-1.5 motion-reduce:transform-none motion-reduce:hover:translate-y-0",
        highlighted
          ? "z-[1] border-maroon/55 shadow-[0_22px_52px_-26px_rgb(139_30_63_/_0.62)] hover:border-gold/50 hover:shadow-[0_26px_56px_-22px_rgb(217_164_65_/_0.3)] lg:-translate-y-2"
          : "border-white/[0.08] shadow-[0_16px_40px_-32px_rgb(13_11_14_/_0.8)] hover:border-white/[0.18] hover:shadow-[0_20px_44px_-28px_rgb(139_30_63_/_0.28)]",
        className,
      )}
    >
      <div className="mb-4 flex min-h-7 items-center">
        {highlighted ? (
          <span className="inline-flex rounded-full border border-gold/35 bg-gold/10 px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-gold">
            Recommended
          </span>
        ) : (
          <span className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-cool">Package</span>
        )}
      </div>

      <Heading as="h3" size="md">
        {pkg.name}
      </Heading>
      <p className="mt-3 text-sm leading-relaxed text-cool">{pkg.description}</p>

      <p className="mt-6 font-display text-[1.85rem] leading-none tracking-[-0.03em] text-gold sm:text-[2.15rem]">
        {formatPackagePrice(pkg)}
      </p>

      {features.length > 0 ? (
        <ul className="mt-6 flex flex-1 flex-col gap-2.5">
          {features.map((item) => (
            <li key={item} className="flex gap-2.5 text-sm leading-snug text-soft/80">
              <Check className="mt-0.5 size-3.5 shrink-0 text-gold" strokeWidth={2.2} aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex-1" />
      )}

      <div className="mt-8">
        <Button
          href={contactInquiryPath({ package: pkg.slug })}
          variant={highlighted ? "accent" : "inverse"}
          size="md"
          className={cn(
            "w-full",
            highlighted && "group-hover:bg-crimson",
          )}
        >
          {pkg.ctaLabel}
        </Button>
      </div>
    </article>
  );
}
