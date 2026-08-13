"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { Reveal } from "@/components/motion/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { projectCategories } from "@/lib/projects";
import { cn } from "@/lib/cn";

export function PortfolioExplorer() {
  const { projects } = useCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") ?? "all";
  const tech = searchParams.get("tech") ?? "all";
  const technologies = [...new Set(projects.flatMap((item) => item.technologies))].sort();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    return projects.filter((project) => {
      const categoryOk = category === "all" || project.category === category;
      const techOk = tech === "all" || project.technologies.includes(tech);
      return categoryOk && techOk;
    });
  }, [category, tech, projects]);

  return (
    <section className="border-t border-white/[0.06] pb-24 pt-8 sm:pb-32">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Selected projects
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Filter by the kind of work — or the stack behind it.
          </Heading>
        </Reveal>

        <div className="mt-10 space-y-6">
          <div>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-cool">
              Category
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Project categories">
              <FilterChip
                label="All"
                active={category === "all"}
                onClick={() => update("category", "all")}
              />
              {projectCategories.map((item) => (
                <FilterChip
                  key={item}
                  label={item}
                  active={category === item}
                  onClick={() => update("category", item)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-cool">
              Technology
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Technologies">
              <FilterChip
                label="All"
                active={tech === "all"}
                onClick={() => update("tech", "all")}
              />
              {technologies.map((item) => (
                <FilterChip
                  key={item}
                  label={item}
                  active={tech === item}
                  onClick={() => update("tech", item)}
                />
              ))}
            </div>
          </div>
        </div>

        {projects.length === 0 ? (
          <p className="mt-16 text-cool">Projects will appear here as they are published.</p>
        ) : filtered.length === 0 ? (
          <p className="mt-16 text-cool">No projects match these filters yet.</p>
        ) : (
          <div className="mt-16 space-y-16">
            {filtered.map((project, index) => (
              <Reveal key={project.slug} delay={(index % 3) * 0.05}>
                <ProjectCard
                  project={project}
                  variant={index % 3 === 1 ? "overlay" : "editorial"}
                />
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

function FilterChip({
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
