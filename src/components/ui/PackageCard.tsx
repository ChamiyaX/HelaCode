import { Button } from "@/components/ui/Button";
import { Caption, Heading } from "@/components/ui/Typography";
import { contactInquiryPath } from "@/lib/inquiry";
import { formatPackagePrice } from "@/lib/packages";
import type { WebsitePackage } from "@/types/content";
import { cn } from "@/lib/cn";

type PackageCardProps = {
  pkg: WebsitePackage;
  className?: string;
};

export function PackageCard({ pkg, className }: PackageCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col border-t pt-8",
        pkg.recommended ? "border-violet" : "border-white/[0.06]",
        className,
      )}
    >
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cool">
        {pkg.recommended ? "Recommended" : "Package"}
      </p>
      <Heading as="h3" size="md" className="mt-4">
        {pkg.name}
      </Heading>
      <p className="mt-3 font-display text-3xl text-cyan">{formatPackagePrice(pkg)}</p>
      <Caption className="mt-4">{pkg.description}</Caption>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button
          href={contactInquiryPath({ package: pkg.slug })}
          variant={pkg.recommended ? "primary" : "secondary"}
          size="sm"
          className="w-full sm:w-auto"
        >
          {pkg.ctaLabel}
        </Button>
        <Button href="/packages" variant="ghost" size="sm" className="w-full sm:w-auto">
          Compare packages
        </Button>
      </div>
    </article>
  );
}
