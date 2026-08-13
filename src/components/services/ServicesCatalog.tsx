"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { cn } from "@/lib/cn";

export function ServicesCatalog() {
  const { services } = useCatalog();
  const [active, setActive] = useState(services[0]?.slug ?? "");
  const tabId = useId();
  const current = services.find((item) => item.slug === active) ?? services[0];

  if (!current) return null;

  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            The work
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Choose a service. Read it like a brief.
          </Heading>
        </Reveal>

        <div className="mt-14 grid gap-10 lg:grid-cols-12">
          <div
            role="tablist"
            aria-label="Services"
            className="flex min-h-11 flex-wrap gap-2 overflow-x-auto pb-2 lg:col-span-4 lg:flex-col lg:overflow-visible"
            onKeyDown={(event) => {
              if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(event.key)) {
                return;
              }
              event.preventDefault();
              const index = services.findIndex((item) => item.slug === active);
              const delta =
                event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
              const next = services[(index + delta + services.length) % services.length];
              if (next) setActive(next.slug);
            }}
          >
            {services.map((item, index) => {
              const selected = item.slug === active;
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  id={`${tabId}-${item.slug}`}
                  aria-selected={selected}
                  aria-controls={`${tabId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(item.slug)}
                  className={cn(
                    "flex min-h-11 shrink-0 items-baseline gap-4 border-b px-1 py-3 text-left transition-colors lg:w-full",
                    selected
                      ? "border-violet text-cyan"
                      : "border-white/[0.06] text-cool hover:text-soft",
                  )}
                >
                  <span className="font-mono text-[0.65rem]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm sm:text-base">{item.name}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`${tabId}-panel`}
            aria-labelledby={`${tabId}-${current.slug}`}
            className="lg:col-span-8"
          >
            <Heading as="h3" size="lg">
              {current.name}
            </Heading>
            <dl className="mt-10 space-y-8">
              <div className="border-t border-white/[0.06] pt-6">
                <dt className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                  What it is
                </dt>
                <dd className="mt-3 max-w-2xl text-lg text-soft">{current.what}</dd>
              </div>
              <div className="border-t border-white/[0.06] pt-6">
                <dt className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                  Who it is for
                </dt>
                <dd className="mt-3 max-w-2xl text-cool">{current.who}</dd>
              </div>
              <div className="border-t border-white/[0.06] pt-6">
                <dt className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                  What you get
                </dt>
                <dd className="mt-3 max-w-2xl text-cool">{current.gets}</dd>
              </div>
              <div className="border-t border-white/[0.06] pt-6">
                <dt className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                  Why it matters
                </dt>
                <dd className="mt-3 max-w-2xl text-cool">{current.why}</dd>
              </div>
            </dl>
            <div className="mt-10">
              <Button href="/packages" size="lg" className="w-full sm:w-auto">
                Choose how you want to start
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
