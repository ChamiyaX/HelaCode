import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { contactInquiryPath } from "@/lib/inquiry";
import { getPublicPackages } from "@/lib/data/public";
import { formatPackagePrice } from "@/lib/packages";
import { isPlaceholder } from "@/lib/about";
import { cn } from "@/lib/cn";

function packageMeta(pkg: { deliveryTime: string; revisions: string }) {
  return [pkg.deliveryTime, pkg.revisions].filter((item) => !isPlaceholder(item)).join(" · ");
}

export async function PackagesIndex() {
  const packages = await getPublicPackages();

  return (
    <section className="py-20 sm:py-28">
      <Container className="space-y-4">
        {packages.map((pkg, index) => (
          <Reveal key={pkg.slug} delay={index * 0.05}>
            <article
              id={pkg.slug}
              className={cn(
                "scroll-mt-24 grid gap-6 border-t py-8 sm:grid-cols-[1fr_auto] sm:items-end sm:py-10",
                pkg.recommended ? "border-violet" : "border-white/[0.06]",
              )}
            >
              <div>
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cyan">
                  {pkg.recommended ? "Recommended" : "Package"}
                </p>
                <Heading as="h2" size="md" className="mt-3">
                  {pkg.name}
                </Heading>
                <p className="mt-4 max-w-2xl text-cool">{pkg.description}</p>
                <p className="mt-4 text-sm text-cool">{pkg.idealFor}</p>
                <p className="mt-5 font-display text-4xl text-cyan">
                  {formatPackagePrice(pkg)}
                </p>
                {packageMeta(pkg) ? (
                  <p className="mt-2 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-cool">
                    {packageMeta(pkg)}
                  </p>
                ) : null}
              </div>
              <div className="flex w-full flex-wrap gap-3 sm:w-auto">
                <Magnetic className="w-full sm:w-auto">
                  <Button href={contactInquiryPath({ package: pkg.slug })} size="lg" className="w-full sm:w-auto">
                    {pkg.ctaLabel}
                  </Button>
                </Magnetic>
              </div>
            </article>
          </Reveal>
        ))}
      </Container>
    </section>
  );
}
