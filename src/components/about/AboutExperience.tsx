import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicCatalog } from "@/lib/data/public";
import { isPlaceholder } from "@/lib/about";

export async function AboutExperience() {
  const { about } = await getPublicCatalog();
  const experience = about.experience;
  const entries = experience.filter(
    (item) => !(isPlaceholder(item.role) && isPlaceholder(item.company)),
  );
  const visible = entries.length > 0 ? entries : experience;

  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Journey
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Experience, as a line — not a résumé dump.
          </Heading>
        </Reveal>

        <ol className="relative mt-16 space-y-0 border-l border-white/[0.06] lg:ml-2">
          {visible.map((item, index) => (
            <Reveal key={`${item.company}-${item.date}-${index}`} delay={index * 0.06}>
              <li className="relative grid gap-3 py-8 pl-8 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-10 lg:pl-12">
                <span className="absolute top-10 -left-px size-2 -translate-x-1/2 rounded-full bg-violet" />
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-cool">
                  {item.date}
                </p>
                <div>
                  <Heading as="h3" size="sm">
                    {item.role}
                  </Heading>
                  <p className="mt-1 text-sm text-cyan">{item.company}</p>
                  <p className="mt-3 max-w-xl text-cool">{item.description}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
