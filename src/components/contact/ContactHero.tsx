"use client";

import { AnimatedText } from "@/components/ui/AnimatedText";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

export function ContactHero({ note }: { note?: string }) {
  return (
    <section className="relative overflow-x-clip bg-graphite text-soft">
      <div className="pointer-events-none absolute right-[12%] top-1/3 h-px w-20 bg-amber" aria-hidden />
      <Container className="flex min-h-[48svh] flex-col justify-end gap-6 pb-12 pt-28 sm:min-h-[72svh] sm:gap-8 sm:pb-24 sm:pt-36 max-md:landscape:min-h-0 max-md:landscape:py-20">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
          Start a project
        </p>
        <AnimatedText
          as="h1"
          text="Let’s build something worth using."
          className="display-hero max-w-4xl font-display text-soft"
        />
        <Reveal delay={0.1}>
          <p className="max-w-xl text-lg leading-relaxed text-soft/70 sm:text-xl">
            {note ??
              "Tell me about the idea. A short brief is enough — what it is, who it is for, and what you want people to do."}
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
