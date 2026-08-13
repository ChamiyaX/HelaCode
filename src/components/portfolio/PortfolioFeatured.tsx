import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { ImageContainer } from "@/components/ui/ImageContainer";
import { Reveal } from "@/components/motion/Reveal";
import { WorkPlaceholder } from "@/components/work/WorkCover";
import { hasMedia, hasPublicText } from "@/lib/projects";
import { projectPath } from "@/lib/routes";
import type { WebsiteProject } from "@/types/content";
import Image from "next/image";

export function PortfolioFeatured({ project }: { project: WebsiteProject }) {
  const cover = hasMedia(project.cover);
  const meta = [project.category, project.year].filter(Boolean).join(" · ");

  return (
    <section className="py-16 sm:py-24">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Featured
          </p>
        </Reveal>
        <article className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-8">
            <Link href={projectPath(project.slug)} className="group block">
              <ImageContainer aspect="aspect-[16/10] sm:aspect-[16/9]">
                {cover ? (
                  <Image
                    src={project.cover}
                    alt={project.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 70vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transform-none"
                  />
                ) : (
                  <WorkPlaceholder />
                )}
              </ImageContainer>
            </Link>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4">
            {meta ? (
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cool">{meta}</p>
            ) : null}
            <Heading as="h2" size="lg" className="mt-3">
              <Link href={projectPath(project.slug)} className="hover:text-cyan">
                {project.title}
              </Link>
            </Heading>
            {hasPublicText(project.excerpt) ? <p className="mt-4 text-cool">{project.excerpt}</p> : null}
            {project.technologies.length > 0 ? (
              <p className="mt-4 text-xs text-cool">{project.technologies.join(" · ")}</p>
            ) : null}
            <Link
              href={projectPath(project.slug)}
              className="mt-6 inline-flex items-center gap-2 text-sm text-cyan"
            >
              View Project
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </Reveal>
        </article>
      </Container>
    </section>
  );
}
