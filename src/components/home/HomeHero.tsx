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
import { HeroDevStage } from "@/components/home/HeroDevStage";

export function HomeHero() {
  const { finished } = useFirstLoad();
  const { about } = useCatalog();
  const firstName = about.name.split(" ")[0] || "Chamidu";
  const role = about.headline || about.role;
  const reduceMotion = useReducedMotion();
  const play = finished || Boolean(reduceMotion);

  return (
    <section className="relative bg-obsidian text-soft">
      <div className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden" aria-hidden>
        <div className="absolute left-0 top-16 h-40 w-40 rounded-full bg-maroon/16 blur-2xl sm:top-24 sm:h-64 sm:w-64 sm:blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-gold/8 blur-3xl" />
      </div>
      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block" aria-hidden>
        <div className="absolute left-0 top-20 h-56 w-56 rounded-full bg-maroon/12 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-gold/7 blur-3xl" />
      </div>

      <Container className="relative z-10 flex min-h-[100svh] flex-col justify-center pt-[5.25rem] pb-12 sm:pt-[5.5rem] sm:pb-14 lg:pt-20 lg:pb-16 max-md:landscape:min-h-0 max-md:landscape:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8 xl:gap-12 min-[1920px]:gap-16">
          <div className="relative z-[2] flex max-w-[34rem] flex-col xl:max-w-[38rem]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.55, delay: 0.02, ease: [0.22, 1, 0.36, 1] }}
            >
              <HelaCodeLogo size="hero" priority onDark className="helacode-hero-logo" />
            </motion.div>

            <motion.div
              className="mt-4 lg:mt-5"
              initial={{ opacity: 0, y: 12 }}
              animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroBuildLine play={play} />
            </motion.div>

            <p className="mt-4 font-mono text-[0.65rem] uppercase tracking-[0.24em] text-gold sm:text-[0.7rem] sm:tracking-[0.28em] lg:mt-5">
              Hi, I’m {firstName}.
            </p>

            <AnimatedText
              as="h1"
              play={play}
              text={role}
              className="display-hero mt-3 max-w-[18ch] font-display text-soft lg:mt-3.5"
            />

            <motion.div
              className="mt-4 max-w-md lg:mt-5 xl:max-w-lg"
              initial={{ opacity: 0, y: 16 }}
              animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.6, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-base leading-[1.7] text-soft/70 sm:text-lg lg:text-[1.0625rem] lg:leading-[1.7] xl:text-lg">
                {about.whatIDo}
              </p>
            </motion.div>

            <motion.div
              className="mt-7 flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-8"
              initial={{ opacity: 0, y: 16 }}
              animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Magnetic className="w-full sm:w-auto">
                <Button href="/work" variant="accent" size="lg" className="h-12 w-full px-7 sm:w-auto">
                  View My Work
                </Button>
              </Magnetic>
              <Button href="/contact" variant="inverse" size="lg" className="h-12 w-full px-7 sm:w-auto">
                Let’s Work Together
              </Button>
            </motion.div>
          </div>

          <div className="relative mx-auto mt-2 w-[min(100%,17.5rem)] sm:w-[20rem] lg:hidden">
            <HeroDevStage play={play} layout="column" />
          </div>

          <div className="relative hidden min-h-0 items-center justify-center overflow-hidden lg:flex">
            <HeroDevStage play={play} layout="column" />
          </div>
        </div>
      </Container>
    </section>
  );
}
