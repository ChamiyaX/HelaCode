import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { approach } from "@/lib/about";

export function AboutApproach() {
  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            How I work
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            A personal path from idea to launch.
          </Heading>
        </Reveal>
        <ol className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {approach.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.06}>
              <li className="border-t border-white/[0.06] pt-6">
                <p className="font-mono text-[0.65rem] text-amber">{item.n}</p>
                <Heading as="h3" size="sm" className="mt-3">
                  {item.title}
                </Heading>
                <p className="mt-3 text-cool">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
