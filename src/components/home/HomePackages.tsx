import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { PackageCard } from "@/components/ui/PackageCard";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicPackages } from "@/lib/data/public";
import Link from "next/link";

export async function HomePackages() {
  const items = await getPublicPackages();
  return (
    <section className="relative overflow-hidden py-16 sm:py-24 lg:py-28 xl:py-32">
      <div className="pointer-events-none absolute inset-0 bg-[#151217]" aria-hidden />
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-72 w-[min(90%,40rem)] -translate-x-1/2 rounded-full bg-maroon/14 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-56 w-56 rounded-full bg-gold/8 blur-3xl"
        aria-hidden
      />

      <Container className="relative">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                Packages
              </p>
              <Heading as="h2" size="xl">
                Choose a package that fits your project.
              </Heading>
              <p className="max-w-xl text-base leading-relaxed text-cool sm:text-lg">
                See what’s included, compare the options, and pick a starting point.
              </p>
            </div>
            <Button href="/packages" variant="secondary" className="w-full sm:w-auto">
              Compare all packages
            </Button>
          </div>
        </Reveal>

        <div className="mt-12 grid items-stretch gap-5 sm:mt-14 md:grid-cols-2 md:gap-6 xl:grid-cols-4">
          {items.length === 0 ? (
            <p className="text-cool">Packages will appear here as they are published.</p>
          ) : (
            items.map((pkg, index) => (
              <Reveal key={pkg.slug} delay={index * 0.1} duration={0.6} className="h-full">
                <PackageCard pkg={pkg} />
              </Reveal>
            ))
          )}
        </div>

        <Reveal>
          <p className="mt-12 text-sm text-cool">
            Not sure which one?{" "}
            <Link href="/start" className="text-gold underline-offset-4 hover:underline">
              Start a project
            </Link>
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
