import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicCatalog } from "@/lib/data/public";
import { isPlaceholder } from "@/lib/about";

export async function AboutStory() {
  const { about } = await getPublicCatalog();
  const personal = isPlaceholder(about.personal) ? null : about.personal;

  return (
    <section className="border-y border-white/[0.06] py-16 sm:py-24 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            My story
          </p>
          <Heading as="h2" size="lg" className="mt-4">
            How I got here — and how I work.
          </Heading>
        </Reveal>
        <div className="space-y-6 text-lg leading-relaxed text-cool lg:col-span-8">
          <Reveal>
            <p className="text-soft">{about.lead}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <p>{about.body}</p>
          </Reveal>
          {personal ? (
            <Reveal delay={0.12}>
              <p>{personal}</p>
            </Reveal>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
