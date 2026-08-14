import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ImageContainer } from "@/components/ui/ImageContainer";
import { Caption, Heading } from "@/components/ui/Typography";
import { WorkPlaceholder } from "@/components/work/WorkCover";
import { hasMedia, hasPublicText } from "@/lib/projects";
import { projectPath } from "@/lib/routes";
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

type ProjectCardProps = {
  project: WebsiteProject;
  variant?: "editorial" | "overlay" | "compact";
  className?: string;
};

export function ProjectCard({
  project,
  variant = "editorial",
  className,
}: ProjectCardProps) {
  const href = projectPath(project.slug);
  const meta = metaLine(project);
  const cover = hasMedia(project.cover);
  const siteUrl = project.liveUrl || project.projectUrl;
  const siteExternal = Boolean(siteUrl?.startsWith("http"));

  if (variant === "compact") {
    return (
      <article className={cn("group border-t border-white/[0.06] pt-5", className)}>
        {meta ? (
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cool">{meta}</p>
        ) : null}
        <Heading as="h3" size="sm" className="mt-2">
          <Link href={href} className="hover:text-cyan">
            {project.title}
          </Link>
        </Heading>
        {hasPublicText(project.excerpt) ? <Caption className="mt-2">{project.excerpt}</Caption> : null}
      </article>
    );
  }

  const stacked = variant === "overlay";

  return (
    <article
      className={cn(
        "group min-w-0",
        stacked ? "grid gap-5" : "grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-end",
        className,
      )}
    >
      <Link
        href={href}
        className="block min-w-0 overflow-hidden border border-white/[0.06] transition-colors duration-500 group-hover:border-gold/35"
      >
        <ImageContainer aspect="aspect-[16/10]">
          {cover ? (
            <Image
              src={project.cover}
              alt={project.title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
            />
          ) : (
            <WorkPlaceholder />
          )}
        </ImageContainer>
      </Link>
      <div className="space-y-3 pb-1">
        {meta ? (
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cool">{meta}</p>
        ) : null}
        <Heading as="h3" size="md">
          <Link href={href} className="inline-flex items-baseline gap-2 hover:text-cyan">
            <span className="transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none">
              {project.title}
            </span>
          </Link>
        </Heading>
        {hasPublicText(project.excerpt) ? <Caption>{project.excerpt}</Caption> : null}
        {project.technologies.length > 0 ? (
          <p className="text-xs text-cool">{project.technologies.slice(0, 4).join(" · ")}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href={href}
            className="inline-flex min-h-11 items-center gap-2 text-sm text-cyan"
          >
            View Project
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" aria-hidden />
          </Link>
          {siteUrl ? (
            <Link
              href={siteUrl}
              className="inline-flex min-h-11 items-center text-sm text-soft/70 hover:text-cyan"
              rel={siteExternal ? "noreferrer noopener" : undefined}
              target={siteExternal ? "_blank" : undefined}
            >
              Live website
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
