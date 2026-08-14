"use client";

import { useState } from "react";
import {
  AppWindow,
  Cloud,
  Cpu,
  Database,
  Layout,
  Palette,
  Server,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { presentSkillCategories, type SkillIconName } from "@/lib/skills";
import { cn } from "@/lib/cn";

const icons: Record<SkillIconName, LucideIcon> = {
  layout: Layout,
  server: Server,
  palette: Palette,
  app: AppWindow,
  database: Database,
  sparkles: Sparkles,
  cloud: Cloud,
  cpu: Cpu,
};

const ease = [0.22, 1, 0.36, 1] as const;

const listVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (index: number) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, ease, delay: 0.08 + index * 0.04 },
  }),
};

export function AboutSkills() {
  const { about } = useCatalog();
  const categories = presentSkillCategories(about.skillGroups);
  const reduceMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="py-16 sm:py-24 lg:py-28 xl:py-32">
      <Container>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease }}
        >
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Skills
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Skills & Technologies
          </Heading>
          <p className="mt-4 max-w-xl text-cool">
            Technologies and tools I use across my projects.
          </p>
        </motion.div>

        <motion.ul
          className="mt-14 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          initial={reduceMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, amount: 0.08 }}
          variants={reduceMotion ? undefined : listVariants}
        >
          {categories.map((group) => {
            const Icon = icons[group.icon];
            const open = openId === group.id;

            return (
              <motion.li
                key={group.id}
                variants={reduceMotion ? undefined : cardVariants}
                className="min-w-0 h-full"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : group.id)}
                  className={cn(
                    "group flex h-full min-h-11 w-full flex-col border bg-elevated/40 p-4 text-left transition-[border-color,background-color,box-shadow] duration-300 sm:p-5",
                    "hover:border-maroon/50 hover:bg-elevated hover:shadow-[0_18px_40px_-28px_rgb(139_30_63_/_0.55)]",
                    "lg:hover:-translate-y-0.5",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
                    "motion-reduce:transform-none",
                    open ? "border-maroon/45" : "border-white/[0.07]",
                  )}
                  aria-expanded={open}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex size-10 items-center justify-center border border-white/[0.08] text-gold transition-transform duration-300",
                        "group-hover:translate-x-0.5 group-hover:border-gold/40",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="h-px w-8 origin-right bg-gradient-to-l from-gold/70 to-transparent transition-transform duration-500 group-hover:scale-x-125" />
                  </span>
                  <Heading as="h3" size="sm" className="mt-5">
                    {group.label}
                  </Heading>
                  <p className="mt-2 text-sm leading-relaxed text-cool">{group.summary}</p>
                  <ul className="mt-5 flex flex-col gap-2">
                    {group.items.map((item, itemIndex) => (
                      <motion.li
                        key={item.id}
                        custom={itemIndex}
                        variants={reduceMotion ? undefined : itemVariants}
                        className={cn(
                          "border-l py-1 pl-3 text-sm text-soft/85",
                          item.featured ? "border-gold/70" : "border-white/[0.1]",
                        )}
                      >
                        <span className="block">{item.name}</span>
                        {item.description ? (
                          <span
                            className={cn(
                              "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                              "max-lg:mt-1 max-lg:grid-rows-[1fr] max-lg:opacity-100",
                              open
                                ? "mt-1 grid-rows-[1fr] opacity-100"
                                : "lg:grid-rows-[0fr] lg:opacity-0 lg:group-hover:mt-1 lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100",
                            )}
                          >
                            <span className="overflow-hidden">
                              <span className="block pb-0.5 text-[0.8rem] leading-relaxed text-muted">
                                {item.description}
                              </span>
                            </span>
                          </span>
                        ) : null}
                      </motion.li>
                    ))}
                  </ul>
                </button>
              </motion.li>
            );
          })}
        </motion.ul>
      </Container>
    </section>
  );
}
