import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading, Lead } from "@/components/ui/Typography";
import { Magnetic } from "@/components/motion/Magnetic";
import { cn } from "@/lib/cn";

type CtaSectionProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  showPackagesLink?: boolean;
  secondaryHref?: string;
  secondaryLabel?: string;
  className?: string;
};

export function CtaSection({
  eyebrow = "Work with me",
  title = "Have a project in mind?",
  description = "Let’s talk about what you’re looking to build.",
  ctaLabel = "Let’s Talk",
  ctaHref = "/contact",
  showPackagesLink = true,
  secondaryHref,
  secondaryLabel,
  className,
}: CtaSectionProps) {
  return (
    <section className={cn("bg-graphite py-16 text-soft sm:py-24 lg:py-28", className)}>
      <Container className="grid gap-10 lg:grid-cols-[1.4fr_0.8fr] lg:items-end">
        <div className="space-y-5">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            {eyebrow}
          </p>
          <Heading as="h2" size="xl" className="text-soft">
            {title}
          </Heading>
          <Lead className="text-soft/70">{description}</Lead>
        </div>
        <div className="flex flex-col items-start gap-4 lg:justify-self-end">
          <Magnetic>
            <Button href={ctaHref} variant="primary" size="lg" className="w-full sm:w-auto">
              {ctaLabel}
            </Button>
          </Magnetic>
          {secondaryHref && secondaryLabel ? (
            <Link
              href={secondaryHref}
              className="inline-flex min-h-11 items-center text-sm text-soft/70 underline-offset-4 hover:text-soft hover:underline"
            >
              {secondaryLabel}
            </Link>
          ) : null}
          {showPackagesLink ? (
            <Link
              href="/packages"
              className="inline-flex min-h-11 items-center text-sm text-soft/70 underline-offset-4 hover:text-soft hover:underline"
            >
              Or compare packages
            </Link>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
