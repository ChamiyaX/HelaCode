"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

export function DemosHero() {
  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <Container className="flex min-h-[68svh] flex-col justify-end gap-8 pb-16 pt-36 sm:min-h-[76svh] sm:pb-24">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          Website demos
        </p>
        <AnimatedText
          as="h1"
          text="Explore what I can build."
          className="max-w-4xl font-display text-5xl leading-[1.5] tracking-[-0.03em] text-soft sm:text-7xl"
        />
        <Reveal delay={0.1}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            Designed starting points you can view, then ask me to customize for your brand.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
