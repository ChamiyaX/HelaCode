import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { processSteps } from "@/lib/content";

export function HomeProcess() {
  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            How I work
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            From idea to a product people can use.
          </Heading>
        </Reveal>

        <ol className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 xl:gap-5">
          {processSteps.map((step, index) => (
            <Reveal key={step.n} delay={index * 0.06}>
              <li className="relative border-t border-white/[0.06] pt-6">
                <p className="font-display text-3xl text-cyan">{step.n}</p>
                <Heading as="h3" size="sm" className="mt-4">
                  {step.title}
                </Heading>
                <p className="mt-3 text-sm leading-relaxed text-cool">{step.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
