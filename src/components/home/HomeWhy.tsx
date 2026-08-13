import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { reasons } from "@/lib/content";

export function HomeWhy() {
  return (
    <section className="bg-graphite py-20 text-soft sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
            Why HelaCode
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl text-soft">
            The site should already feel like the work.
          </Heading>
        </Reveal>

        <ul className="mt-16 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {reasons.map((reason, index) => (
            <Reveal key={reason.title} delay={index * 0.05}>
              <li className="border-t border-white/12 pt-6">
                <p className="font-mono text-[0.65rem] text-amber">0{index + 1}</p>
                <Heading as="h3" size="sm" className="mt-3 text-soft">
                  {reason.title}
                </Heading>
                <p className="mt-3 text-soft/65">{reason.body}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
