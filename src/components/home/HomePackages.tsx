import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { PackageCard } from "@/components/ui/PackageCard";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicPackages } from "@/lib/data/public";
import Link from "next/link";

export async function HomePackages() {
  const packages = await getPublicPackages();
  return (
    <section className="border-t border-white/[0.06] py-16 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                Packages
              </p>
              <Heading as="h2" size="xl">
                Clear starting points. Room to go further.
              </Heading>
            </div>
            <Button href="/packages" variant="secondary" className="w-full sm:w-auto">
              View all packages
            </Button>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-10 md:grid-cols-2 xl:grid-cols-4">
          {packages.length === 0 ? (
            <p className="text-cool">Packages will appear here as they are published.</p>
          ) : (
            packages.map((pkg, index) => (
                <Reveal key={pkg.slug} delay={index * 0.08}>
                  <PackageCard pkg={pkg} />
                </Reveal>
              ))
          )}
        </div>

        <Reveal>
          <p className="mt-12 text-sm text-cool">
            Ready?{" "}
            <Link href="/contact" className="text-cyan underline-offset-4 hover:underline">
              Let’s Talk
            </Link>
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
