"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { DemoCard } from "@/components/ui/DemoCard";
import { Reveal } from "@/components/motion/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { cn } from "@/lib/cn";

const tabs = [
  { id: "all", label: "All" },
  { id: "projects", label: "Projects" },
  { id: "demos", label: "Website Demos" },
] as const;

type WorkTab = (typeof tabs)[number]["id"];

function parseTab(value: string | null): WorkTab {
  if (value === "projects" || value === "demos") return value;
  return "all";
}

export function WorkExplorer() {
  const { projects, demos } = useCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseTab(searchParams.get("type"));

  const setTab = (next: WorkTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") {
      params.delete("type");
    } else {
      params.set("type", next);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const items = useMemo(() => {
    const projectItems = projects.map((project) => ({
      kind: "project" as const,
      slug: project.slug,
      project,
    }));
    const demoItems = demos.map((demo) => ({
      kind: "demo" as const,
      slug: demo.slug,
      demo,
    }));

    if (tab === "projects") return projectItems;
    if (tab === "demos") return demoItems;
    return [...projectItems, ...demoItems];
  }, [demos, projects, tab]);

  return (
    <section className="border-t border-white/[0.06] pb-20 pt-8 sm:pb-32">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Selected work
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Projects I have built, and website demos you can start from.
          </Heading>
        </Reveal>

        <div className="mt-10 flex flex-wrap gap-2" role="tablist" aria-label="Work type">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "min-h-11 border px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] transition-colors",
                tab === item.id
                  ? "border-maroon/60 bg-maroon/15 text-soft"
                  : "border-white/[0.08] text-cool hover:border-white/20 hover:text-soft",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="mt-16 text-cool">
            {tab === "demos"
              ? "Website demos will appear here as they are published."
              : tab === "projects"
                ? "Projects will appear here as they are published."
                : "Work will appear here as it is published."}
          </p>
        ) : (
          <div className="mt-16 space-y-12 sm:space-y-16">
            {items.map((item, index) => (
              <Reveal key={`${item.kind}-${item.slug}`} delay={(index % 3) * 0.05}>
                {item.kind === "project" ? (
                  <ProjectCard project={item.project} variant="editorial" />
                ) : (
                  <DemoCard demo={item.demo} />
                )}
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
