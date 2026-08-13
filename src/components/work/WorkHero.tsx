"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

export function WorkHero() {
  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <Container className="flex min-h-[52svh] flex-col justify-end gap-6 pb-12 pt-28 sm:min-h-[76svh] sm:gap-8 sm:pb-24 sm:pt-36 max-md:landscape:min-h-0 max-md:landscape:py-20">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          My Works
        </p>
        <AnimatedText
          as="h1"
          text="A selection of websites and digital projects I’ve built."
          className="display-hero max-w-4xl font-display text-soft"
        />
        <Reveal delay={0.1}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            Each piece is published only when it is real. Empty slots are waiting for the next site.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
