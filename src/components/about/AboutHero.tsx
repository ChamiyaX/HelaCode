"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

export function AboutHero() {
  const { about } = useCatalog();
  const firstName = about.name.split(" ")[0] || "Chamidu";

  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-0 top-0 h-px w-full bg-amber/30" />
        <div className="absolute bottom-24 left-[12%] h-32 w-px bg-violet/80" />
      </div>
      <Container className="flex min-h-[52svh] flex-col justify-end gap-6 pb-12 pt-28 sm:min-h-[76svh] sm:gap-8 sm:pb-24 sm:pt-36 lg:min-h-[80svh] max-md:landscape:min-h-0 max-md:landscape:py-20">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          About · HelaCode
        </p>
        <AnimatedText
          as="h1"
          text={`I’m ${firstName}.`}
          className="display-hero font-display text-soft"
        />
        <Reveal delay={0.12}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            {about.headline || "The person behind HelaCode — building modern digital experiences."}
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
