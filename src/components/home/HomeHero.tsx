"use client";

import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { AnimatedText } from "@/components/ui/AnimatedText";
import { Magnetic } from "@/components/motion/Magnetic";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { useFirstLoad } from "@/components/providers/FirstLoad";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { HeroBuildLine } from "@/components/home/HeroBuildLine";

export function HomeHero() {
  const { finished } = useFirstLoad();
  const { about } = useCatalog();
  const firstName = about.name.split(" ")[0] || "Chamidu";
  const role = about.headline || about.role;
  const reduceMotion = useReducedMotion();
  const play = finished || Boolean(reduceMotion);

  return (
    <section className="relative overflow-x-clip bg-obsidian text-soft">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-16 top-16 h-40 w-40 rounded-full bg-maroon/16 blur-2xl sm:-left-24 sm:top-24 sm:h-64 sm:w-64 sm:blur-3xl" />
        <div className="absolute right-[8%] top-1/3 hidden h-px w-[min(28vw,18rem)] bg-gold/35 lg:block" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-gold/8 blur-3xl" />
      </div>

      <Container className="relative flex min-h-[100svh] flex-col justify-center pb-16 pt-28 sm:pb-24 sm:pt-32 lg:py-36 max-md:landscape:min-h-0 max-md:landscape:py-20">
        <div className="max-w-4xl space-y-6 sm:space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.55, delay: 0.02, ease: [0.22, 1, 0.36, 1] }}
          >
            <HelaCodeLogo size="hero" priority onDark />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <HeroBuildLine play={play} />
          </motion.div>

          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-gold sm:text-[0.7rem] sm:tracking-[0.28em]">
            Hi, I’m {firstName}.
          </p>

          <AnimatedText
            as="h1"
            play={play}
            text={role}
            className="display-hero font-display text-soft"
          />

          <motion.div
            className="max-w-xl"
            initial={{ opacity: 0, y: 16 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="overflow-visible text-base leading-[1.7] text-soft/70 sm:text-lg lg:text-xl">
              {about.whatIDo}
            </p>
          </motion.div>

          <motion.div
            className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap"
            initial={{ opacity: 0, y: 16 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Magnetic className="w-full sm:w-auto">
              <Button href="/work" variant="accent" size="lg" className="w-full sm:w-auto">
                View My Work
              </Button>
            </Magnetic>
            <Button href="/contact" variant="inverse" size="lg" className="w-full sm:w-auto">
              Let’s Work Together
            </Button>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
