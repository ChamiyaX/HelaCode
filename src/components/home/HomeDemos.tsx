import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { DemoCard } from "@/components/ui/DemoCard";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicDemos } from "@/lib/data/public";

export async function HomeDemos() {
  const all = await getPublicDemos();
  const featured = (all.filter((item) => item.featured).length
    ? all.filter((item) => item.featured)
    : all
  ).slice(0, 3);

  return (
    <section className="py-20 sm:py-28">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                Website demos
              </p>
              <Heading as="h2" size="xl">
                Explore what I can build.
              </Heading>
              <p className="text-lg text-cool">
                Premade website directions — view the design, see the features, then ask me to customize one.
              </p>
            </div>
            <Button href="/work?type=demos" variant="primary">
              Explore website demos
            </Button>
          </div>
        </Reveal>

        <div className="mt-16 grid gap-10 lg:grid-cols-2">
          {featured.length === 0 ? (
            <p className="text-cool">Premade websites will appear here as they are published.</p>
          ) : (
            featured.map((demo, index) => (
              <Reveal key={demo.slug} delay={index * 0.08} className={index === 0 ? "lg:col-span-2" : ""}>
                <DemoCard demo={demo} featured={index === 0} />
              </Reveal>
            ))
          )}
        </div>
      </Container>
    </section>
  );
}
