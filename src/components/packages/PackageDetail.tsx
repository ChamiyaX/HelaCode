import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { contactInquiryPath } from "@/lib/inquiry";
import { formatPackagePrice } from "@/lib/packages";
import { packagePath } from "@/lib/routes";
import type { WebsitePackage } from "@/types/content";

type PackageDetailProps = {
  pkg: WebsitePackage;
  packages: WebsitePackage[];
};

export function PackageDetail({ pkg, packages }: PackageDetailProps) {
  const others = packages.filter((item) => item.slug !== pkg.slug);

  return (
    <main id="content" className="flex-1">
      <section className="bg-graphite pt-32 pb-16 text-soft sm:pt-36 sm:pb-20">
        <Container>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
            {pkg.recommended ? "Recommended package" : "Package"}
          </p>
          <Heading as="h1" size="display" className="mt-4 text-soft">
            {pkg.name}
          </Heading>
          <p className="mt-6 max-w-2xl text-lg text-soft/70">{pkg.description}</p>
          <p className="mt-8 font-display text-5xl text-amber">{formatPackagePrice(pkg)}</p>
          <p className="mt-3 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-soft/50">
            {pkg.deliveryTime} · {pkg.revisions} · {pkg.support}
          </p>
          <div className="mt-10">
            <Magnetic>
              <Button href={contactInquiryPath({ package: pkg.slug })} variant="accent" size="lg">
                {pkg.ctaLabel}
              </Button>
            </Magnetic>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid gap-16 lg:grid-cols-2">
          <Reveal>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              Included
            </p>
            <ul className="mt-6 space-y-3">
              {pkg.features.map((item) => (
                <li key={item} className="border-t border-white/[0.06] pt-3 text-soft">
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              Not included
            </p>
            <ul className="mt-6 space-y-3">
              {pkg.limitations.map((item) => (
                <li key={item} className="border-t border-white/[0.06] pt-3 text-cool">
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        </Container>
      </section>

      <section className="border-t border-white/[0.06] py-16 sm:py-20">
        <Container>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
            Other packages
          </p>
          <ul className="mt-8 divide-y divide-white/[0.06]">
            {others.map((item) => (
              <li key={item.slug} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <Heading as="h2" size="sm">
                  {item.name}
                </Heading>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm text-cool">{formatPackagePrice(item)}</span>
                  <Button href={packagePath(item.slug)} variant="secondary" size="sm">
                    View
                  </Button>
                  <Button href={contactInquiryPath({ package: item.slug })} size="sm">
                    {item.ctaLabel}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </main>
  );
}
