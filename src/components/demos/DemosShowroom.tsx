"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { DemoCard } from "@/components/ui/DemoCard";
import { Reveal } from "@/components/motion/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { demoCategories } from "@/lib/demos";
import { cn } from "@/lib/cn";

export function DemosShowroom() {
  const { demos } = useCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") ?? "all";
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const updateCategory = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "all") next.delete("category");
    else next.set("category", value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return demos.filter((demo) => {
      const categoryOk = category === "all" || demo.category === category;
      const searchOk =
        !needle ||
        demo.name.toLowerCase().includes(needle) ||
        demo.excerpt.toLowerCase().includes(needle) ||
        demo.category.toLowerCase().includes(needle);
      return categoryOk && searchOk;
    });
  }, [category, query, demos]);

  const featured = filtered.filter((demo) => demo.featured);
  const rest = filtered.filter((demo) => !demo.featured);

  return (
    <section className="py-16 sm:py-24">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Showroom
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Browse the kind of site — then open a demo.
          </Heading>
        </Reveal>

        <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Demo categories">
            <Chip label="All" active={category === "all"} onClick={() => updateCategory("all")} />
            {demoCategories.map((item) => (
              <Chip
                key={item}
                label={item}
                active={category === item}
                onClick={() => updateCategory(item)}
              />
            ))}
          </div>
          <label className="block w-full max-w-xs">
            <span className="sr-only">Search demos</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search demos"
              className="w-full border-0 border-b border-white/10 bg-transparent py-2 text-sm text-soft outline-none placeholder:text-muted focus:border-cyan"
            />
          </label>
        </div>

        {demos.length === 0 ? (
          <p className="mt-16 text-cool">Website demos will appear here when they are published from the admin panel.</p>
        ) : filtered.length === 0 ? (
          <p className="mt-16 text-cool">No demos match that search yet.</p>
        ) : (
          <div className="mt-14 space-y-10">
            {featured.length > 0 ? (
              <div className="grid gap-10 lg:grid-cols-2">
                {featured.map((demo, index) => (
                  <Reveal key={demo.slug} delay={index * 0.06}>
                    <DemoCard demo={demo} featured />
                  </Reveal>
                ))}
              </div>
            ) : null}
            {rest.length > 0 ? (
              <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-3">
                {rest.map((demo, index) => (
                  <Reveal key={demo.slug} delay={index * 0.04}>
                    <DemoCard demo={demo} />
                  </Reveal>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </Container>
    </section>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-10 border px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] transition-colors",
        active
          ? "border-maroon/60 bg-maroon/15 text-soft"
          : "border-white/[0.08] text-cool hover:border-white/20 hover:text-soft",
      )}
    >
      {label}
    </button>
  );
}
