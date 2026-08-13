"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

export function PortfolioHero() {
  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <Container className="flex min-h-[68svh] flex-col justify-end gap-8 pb-16 pt-36 sm:min-h-[76svh] sm:pb-24">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          Portfolio
        </p>
        <AnimatedText
          as="h1"
          text="Things I have built — and things I am still making."
          className="max-w-4xl font-display text-5xl leading-[1.5] tracking-[-0.03em] text-soft sm:text-7xl"
        />
        <Reveal delay={0.1}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            Projects, experiments, and concepts. Status is always honest — nothing here is dressed up as a client win it is not.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
