import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicProjects } from "@/lib/data/public";
import { homepageWorks } from "@/lib/projects";

export async function HomeSelectedWork() {
  const all = await getPublicProjects();
  const works = homepageWorks(all, 6);

  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container className="space-y-12 sm:space-y-16">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl space-y-4 overflow-visible">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                My Works
              </p>
              <Heading as="h2" size="xl" className="overflow-visible">
                A selection of websites and digital projects I’ve built.
              </Heading>
            </div>
            <Button href="/work" variant="secondary" className="w-full sm:w-auto">
              View all works
            </Button>
          </div>
        </Reveal>

        {works.length === 0 ? (
          <p className="text-cool">Works will appear here as they are published.</p>
        ) : (
          <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-x-8 md:gap-y-14 lg:gap-x-10 lg:gap-y-16">
            {works.map((project, index) => (
              <Reveal key={project.slug} delay={(index % 4) * 0.05} className="min-w-0">
                <ProjectCard project={project} variant="overlay" />
              </Reveal>
            ))}
          </div>
        )}
        <Reveal>
          <p className="text-sm text-cool">
            Need something like this?{" "}
            <Link href="/services" className="text-cyan underline-offset-4 hover:underline">
              See what I can build for you
            </Link>
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
