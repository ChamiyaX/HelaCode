import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { ImageContainer } from "@/components/ui/ImageContainer";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { CtaSection } from "@/components/ui/CtaSection";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { CaseStudyHero } from "@/components/portfolio/CaseStudyHero";
import { getRelatedFrom, hasMedia, hasPublicText } from "@/lib/projects";
import type { WebsiteProject } from "@/types/content";

export function CaseStudyView({
  project,
  projects,
}: {
  project: WebsiteProject;
  projects: WebsiteProject[];
}) {
  const related = getRelatedFrom(projects, project.slug);
  const gallery = project.screenshots.filter((shot) => hasMedia(shot.src));
  const narrative = [
    { label: "Overview", body: project.overview },
    { label: "Problem", body: project.problem },
    { label: "Solution", body: project.solution },
    { label: "Design approach", body: project.designApproach },
  ].filter((block) => hasPublicText(block.body));
  const facts = [
    project.client && !project.client.startsWith("[") ? { label: "Client", value: project.client } : null,
    project.status && project.status !== "Concept" ? { label: "Status", value: project.status } : null,
    project.industry ? { label: "Industry", value: project.industry } : null,
    project.year ? { label: "Year", value: String(project.year) } : null,
    project.category ? { label: "Category", value: project.category } : null,
  ].filter((item): item is { label: string; value: string } => Boolean(item));

  return (
    <main id="content" className="flex-1">
      <CaseStudyHero project={project} />

      {narrative.length > 0 || facts.length > 0 ? (
        <section className="py-16 sm:py-24">
          <Container className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                Project
              </p>
              <Heading as="h2" size="lg" className="mt-4">
                {project.title}
              </Heading>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-8">
              {narrative.map((block) => (
                <article key={block.label} className="border-t border-white/[0.06] py-8 first:border-t-0 first:pt-0">
                  <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                    {block.label}
                  </p>
                  <p className="mt-3 text-lg leading-relaxed text-soft">{block.body}</p>
                </article>
              ))}
              {facts.length > 0 ? (
                <dl className="mt-4 grid gap-8 sm:grid-cols-2">
                  {facts.map((item) => (
                    <div key={item.label}>
                      <dt className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                        {item.label}
                      </dt>
                      <dd className="mt-2 text-soft">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </Reveal>
          </Container>
        </section>
      ) : null}

      {project.features.length > 0 ? (
        <section className="py-16 sm:py-24">
          <Container>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Key features
            </p>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2">
              {project.features.map((item, index) => (
                <Reveal key={item} delay={index * 0.05}>
                  <li className="border-t border-white/[0.06] pt-5">
                    <p className="font-mono text-[0.65rem] text-amber">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <p className="mt-3 text-soft">{item}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {project.technologies.length > 0 ? (
        <section className="bg-graphite py-16 text-soft sm:py-24">
          <Container>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
              Technologies
            </p>
            <ul className="mt-10 flex flex-wrap gap-3">
              {project.technologies.map((item) => (
                <li
                  key={item}
                  className="border border-white/15 px-4 py-2 font-mono text-[0.7rem] uppercase tracking-[0.16em]"
                >
                  {item}
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {gallery.length > 0 ? (
        <section className="py-16 sm:py-24">
          <Container>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Gallery
            </p>
            <div className="mt-12 grid gap-6">
              {gallery.map((frame, index) => (
                <Reveal key={`${frame.src}-${index}`}>
                  <figure>
                    <ImageContainer aspect="aspect-[16/10]">
                      <Image
                        src={frame.src}
                        alt={frame.alt || project.title}
                        fill
                        sizes="100vw"
                        className="object-cover"
                      />
                    </ImageContainer>
                    {frame.caption ? (
                      <figcaption className="mt-3 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-cool">
                        {frame.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {project.results.length > 0 ? (
        <section className="border-y border-white/[0.06] py-16 sm:py-24">
          <Container>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Outcomes
            </p>
            <ol className="mt-8 space-y-6">
              {project.results.map((item) => (
                <li key={item} className="border-t border-white/[0.06] pt-5 text-lg text-soft">
                  {item}
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {project.liveUrl || project.githubUrl || project.projectUrl ? (
        <section className="py-16">
          <Container className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {project.liveUrl ? (
              <Button href={project.liveUrl} target={project.liveUrl.startsWith("http") ? "_blank" : undefined}>
                Live website
              </Button>
            ) : null}
            {project.githubUrl ? (
              <Button href={project.githubUrl} variant="secondary" target="_blank" rel="noreferrer noopener">
                GitHub
              </Button>
            ) : null}
            {project.projectUrl ? (
              <Button href={project.projectUrl} variant="ghost">
                Project
              </Button>
            ) : null}
          </Container>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="border-t border-white/[0.06] py-16 sm:py-24">
          <Container>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              Further work
            </p>
            <div className="mt-10 grid gap-10 lg:grid-cols-2">
              {related.map((item) => (
                <ProjectCard key={item.slug} project={item} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <CtaSection
        eyebrow="Need something like this?"
        title="Here is what I can build for you."
        description="Tell me the idea. I’ll help shape a site or product that fits."
        ctaLabel="See services"
        ctaHref="/services"
        showPackagesLink={false}
      />
    </main>
  );
}
