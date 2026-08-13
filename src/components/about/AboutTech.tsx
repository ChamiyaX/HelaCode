import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicCatalog } from "@/lib/data/public";

export async function AboutTech() {
  const { about } = await getPublicCatalog();
  const technologies = about.technologies;
  return (
    <section className="border-y border-white/[0.06] py-20 sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Technologies
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Tools I have used or explored. Not a claim of mastery in each.
          </Heading>
        </Reveal>
        <Reveal delay={0.08}>
          <ul className="mt-12 flex flex-wrap gap-3">
            {technologies.map((tech) => (
              <li
                key={tech}
                className="border border-white/[0.06] px-4 py-2 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-soft"
              >
                {tech}
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
