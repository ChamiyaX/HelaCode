import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { philosophy } from "@/lib/about";

export function AboutPhilosophy() {
  return (
    <section className="bg-graphite py-20 text-soft sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
            Philosophy
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl text-soft">
            How I think about design and development.
          </Heading>
        </Reveal>
        <ol className="mt-16 space-y-10">
          {philosophy.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.07}>
              <li className="grid gap-4 border-t border-white/12 pt-8 lg:grid-cols-12 lg:gap-10">
                <p className="font-mono text-sm text-amber lg:col-span-2">0{index + 1}</p>
                <Heading as="h3" size="sm" className="text-soft lg:col-span-4">
                  {item.title}
                </Heading>
                <p className="text-soft/70 lg:col-span-6">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
