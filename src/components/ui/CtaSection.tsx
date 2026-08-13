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
  className?: string;
};

export function CtaSection({
  eyebrow = "Work with me",
  title = "If this site feels like the standard you want, let’s build yours.",
  description = "Share the idea. I’ll help turn it into a website people can use.",
  ctaLabel = "Request a website",
  ctaHref = "/contact",
  showPackagesLink = true,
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
