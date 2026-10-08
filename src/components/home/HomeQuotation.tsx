"use client";

import { motion } from "motion/react";
import { Container } from "@/components/ui/Container";
import { Heading, Lead } from "@/components/ui/Typography";
import { Button } from "@/components/ui/Button";
import { Magnetic } from "@/components/motion/Magnetic";
import { Reveal } from "@/components/motion/Reveal";

const steps = [
  {
    number: "01",
    title: "Tell Us About Your Project",
    description: "Share your vision, goals, and requirements through our guided questionnaire.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
      </svg>
    ),
  },
  {
    number: "02",
    title: "Choose Your Features",
    description: "Select the functionality and features that match your business needs.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    number: "03",
    title: "Get an Estimated Cost",
    description: "See a dynamic project estimate based on your selections instantly.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    number: "04",
    title: "Receive Your Official Quotation",
    description: "We review your requirements and deliver a detailed quotation to your portal.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
    ),
  },
];

export function HomeQuotation() {
  return (
    <section className="relative overflow-hidden bg-obsidian py-20 sm:py-28 lg:py-32">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-gold/[0.04] blur-3xl" />
        <div className="absolute -right-32 top-1/4 h-80 w-80 rounded-full bg-maroon/[0.08] blur-3xl" />
      </div>

      <Container className="relative">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <Reveal>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-gold">
              Free Project Estimate
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <Heading as="h2" size="xl" className="mt-4 text-soft">
              Get Your Project Estimate
            </Heading>
          </Reveal>
          <Reveal delay={0.1}>
            <Lead className="mx-auto mt-5 max-w-xl text-soft/70">
              Tell us what you need, choose the features you want, and get an estimated project cost instantly.
            </Lead>
          </Reveal>
        </div>

        {/* Process steps */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:gap-8">
          {steps.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08}>
              <motion.div
                className="group relative rounded-2xl border border-white/[0.06] bg-graphite/50 p-6 transition-colors hover:border-gold/20 hover:bg-graphite/80 lg:p-8"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold transition-colors group-hover:bg-gold/15">
                  {step.icon}
                </div>
                <p className="mt-5 font-mono text-xs tracking-widest text-gold/60">
                  {step.number}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-soft">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-soft/60">
                  {step.description}
                </p>
              </motion.div>
            </Reveal>
          ))}
        </div>

        {/* Distinction callout */}
        <Reveal delay={0.35}>
          <div className="mx-auto mt-14 max-w-2xl rounded-2xl border border-white/[0.06] bg-graphite/40 p-6 text-center lg:mt-16 lg:p-8">
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
              <div className="flex-1 text-center sm:text-right">
                <p className="text-xs font-medium uppercase tracking-wider text-cyan">
                  Instant
                </p>
                <p className="mt-1 text-lg font-semibold text-soft">
                  Estimated Project Cost
                </p>
                <p className="mt-1 text-sm text-soft/60">
                  Dynamic calculation based on your selections
                </p>
              </div>
              <div className="hidden h-16 w-px bg-white/10 sm:block" aria-hidden />
              <div className="h-px w-16 bg-white/10 sm:hidden" aria-hidden />
              <div className="flex-1 text-center sm:text-left">
                <p className="text-xs font-medium uppercase tracking-wider text-gold">
                  After Review
                </p>
                <p className="mt-1 text-lg font-semibold text-soft">
                  Official Quotation
                </p>
                <p className="mt-1 text-sm text-soft/60">
                  Detailed proposal delivered to your portal
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        {/* CTA */}
        <Reveal delay={0.4}>
          <div className="mt-12 flex flex-col items-center gap-4 text-center lg:mt-14">
            <Magnetic>
              <Button href="/start" variant="primary" size="lg" className="px-10">
                Get Your Quotation
                <svg className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                </svg>
              </Button>
            </Magnetic>
            <p className="text-sm text-soft/50">
              No commitment required. Takes only 3 minutes.
            </p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
