import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { ImageContainer } from "@/components/ui/ImageContainer";
import { WorkPlaceholder } from "@/components/work/WorkCover";
import { hasMedia, hasPublicText } from "@/lib/projects";
import type { WebsiteProject } from "@/types/content";
import { cn } from "@/lib/cn";

function metaLine(project: WebsiteProject) {
  return [
    project.category,
    project.status && project.status !== "Concept" ? project.status : null,
    project.year,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function CaseStudyHero({ project }: { project: WebsiteProject }) {
  const meta = metaLine(project);
  const cover = hasMedia(project.cover);

  return (
    <section className="bg-obsidian pt-28 pb-12 sm:pt-40 sm:pb-16">
      <Container>
        <Link
          href="/work"
          className="inline-flex min-h-11 items-center font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cool hover:text-cyan"
        >
          ← Back to Works
        </Link>
        {meta ? (
          <p className="mt-8 font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            {meta}
          </p>
        ) : null}
        <Heading as="h1" size="display" className="mt-4 max-w-4xl">
          {project.title}
        </Heading>
        {hasPublicText(project.excerpt) ? (
          <p className="mt-6 max-w-xl text-base text-cool sm:text-lg">{project.excerpt}</p>
        ) : null}
        <div className={cn("mt-10", cover ? "" : "")}>
          <ImageContainer aspect="aspect-[16/10]">
            {cover ? (
              <Image
                src={project.cover}
                alt={project.title}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            ) : (
              <WorkPlaceholder />
            )}
          </ImageContainer>
        </div>
      </Container>
    </section>
  );
}
