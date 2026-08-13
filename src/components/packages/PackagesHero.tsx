"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

export function PackagesHero() {
  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <div className="pointer-events-none absolute left-[8%] top-1/3 h-px w-24 bg-violet" aria-hidden />
      <Container className="flex min-h-[52svh] flex-col justify-end gap-6 pb-12 pt-28 sm:min-h-[78svh] sm:gap-8 sm:pb-24 sm:pt-36 max-md:landscape:min-h-0 max-md:landscape:py-20">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          Packages
        </p>
        <AnimatedText
          as="h1"
          text="Here are the options."
          className="display-hero max-w-4xl font-display text-soft"
        />
        <Reveal delay={0.1}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            Starting points for a website. Pricing is set per project — nothing here is a made-up number.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
