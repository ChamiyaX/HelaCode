import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicCatalog } from "@/lib/data/public";
import { isPlaceholder } from "@/lib/about";

export async function AboutBeyond() {
  const { about } = await getPublicCatalog();
  const title = about.beyondWebTitle || "Beyond the Web";
  const lead = isPlaceholder(about.beyondWebLead) ? "" : about.beyondWebLead;
  const items = about.beyondWebItems.filter((item) => !isPlaceholder(item));
  if (!lead && items.length === 0) return null;

  return (
    <section className="border-t border-white/[0.06] py-16 sm:py-24 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Also
          </p>
          <Heading as="h2" size="lg" className="mt-4">
            {title}
          </Heading>
          {lead ? <p className="mt-5 max-w-md text-lg leading-relaxed text-cool">{lead}</p> : null}
        </Reveal>
        {items.length ? (
          <Reveal delay={0.08} className="lg:col-span-7 lg:pt-10">
            <ul className="flex flex-wrap gap-3">
              {items.map((item) => (
                <li
                  key={item}
                  className="border border-white/[0.08] px-4 py-2 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-soft"
                >
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </Container>
    </section>
  );
}
