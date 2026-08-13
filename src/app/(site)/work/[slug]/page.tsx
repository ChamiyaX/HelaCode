import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/portfolio/CaseStudyView";
import { DemoDetail } from "@/components/demos/DemoDetail";
import { createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { hasMedia, hasPublicText } from "@/lib/projects";
import {
  getPublicDemo,
  getPublicDemos,
  getPublicProject,
  getPublicProjects,
} from "@/lib/data/public";

type WorkParams = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = true;

export async function generateStaticParams() {
  const [projects, demos] = await Promise.all([getPublicProjects(), getPublicDemos()]);
  const slugs = new Set([...projects, ...demos].map((item) => item.slug));
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: WorkParams) {
  const { slug } = await params;
  const [project, demo] = await Promise.all([getPublicProject(slug), getPublicDemo(slug)]);

  if (project) {
    return createMetadata({
      title: project.title,
      description: hasPublicText(project.excerpt)
        ? project.excerpt
        : `${project.title} — work by ${siteConfig.personName}.`,
      path: `/work/${project.slug}`,
      image: hasMedia(project.cover) ? project.cover : undefined,
    });
  }

  if (demo) {
    return createMetadata({
      title: demo.name,
      description: demo.excerpt,
      path: `/work/${demo.slug}`,
    });
  }

  return createMetadata({
    title: "Work",
    description: "HelaCode work.",
    path: `/work/${slug}`,
    noIndex: true,
  });
}

export default async function WorkDetailPage({ params }: WorkParams) {
  const { slug } = await params;
  const [project, demo, projects, demos] = await Promise.all([
    getPublicProject(slug),
    getPublicDemo(slug),
    getPublicProjects(),
    getPublicDemos(),
  ]);

  if (project) {
    return <CaseStudyView project={project} projects={projects} />;
  }

  if (demo) {
    return <DemoDetail demo={demo} demos={demos} />;
  }

  notFound();
}
