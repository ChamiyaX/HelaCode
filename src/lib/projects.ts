import type { ProjectCategory, WebsiteProject } from "@/types/content";

export const projectCategories: ProjectCategory[] = [
  "Website",
  "Web Application",
  "E-commerce",
  "Portfolio",
  "Landing Page",
  "Other",
];

function placeholderWork(index: number): WebsiteProject {
  const n = String(index).padStart(2, "0");
  return {
    slug: `work-${n}`,
    title: `Work ${n}`,
    excerpt: "Project description coming soon.",
    category: "Website",
    cover: "",
    technologies: [],
    year: null,
    status: "Concept",
    featured: false,
    published: true,
    displayOrder: index,
    caseStudy: true,
    layout: "editorial",
    overview: "",
    client: "",
    industry: "",
    problem: "",
    solution: "",
    designApproach: "",
    features: [],
    results: [],
    screenshots: [],
  };
}

/** Six temporary CMS records — replace from Admin → My Works. */
export const projects: WebsiteProject[] = [1, 2, 3, 4, 5, 6].map(placeholderWork);

export function hasPublicText(value?: string | null) {
  const text = value?.trim() ?? "";
  if (!text) return false;
  if (/^project description coming soon\.?$/i.test(text)) return false;
  return true;
}

export function hasMedia(src?: string | null) {
  return Boolean(src?.trim());
}

export function getProject(slug: string) {
  return projects.find((item) => item.slug === slug);
}

export function getFeaturedProjects() {
  return projects.filter((item) => item.featured && item.published);
}

export function homepageWorks(list: WebsiteProject[], limit = 6) {
  const published = list
    .filter((item) => item.published !== false)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
  const featured = published.filter((item) => item.featured);
  if (featured.length >= limit) return featured.slice(0, limit);
  if (featured.length > 0) {
    const rest = published.filter((item) => !item.featured);
    return [...featured, ...rest].slice(0, limit);
  }
  return published.slice(0, limit);
}

export function getProjectTechnologies() {
  return [...new Set(projects.flatMap((item) => item.technologies))].sort();
}

export function getRelatedFrom(list: WebsiteProject[], slug: string, limit = 2) {
  const current = list.find((item) => item.slug === slug);
  const pool = list.filter((item) => item.slug !== slug && item.published !== false);
  if (!current) return pool.slice(0, limit);
  return pool
    .sort((a, b) => Number(b.category === current.category) - Number(a.category === current.category))
    .slice(0, limit);
}

export function getRelatedProjects(slug: string, limit = 2) {
  return getRelatedFrom(projects, slug, limit);
}
