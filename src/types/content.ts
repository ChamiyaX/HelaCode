export type ProjectCategory = string;

export type ProjectLayout = "immersive" | "editorial" | "split" | "minimal";

export type ProjectStatus = "Completed" | "In Progress" | "Experiment" | "Concept";

export const projectStatuses: ProjectStatus[] = [
  "Completed",
  "In Progress",
  "Experiment",
  "Concept",
];

export type ProjectScreenshot = {
  src: string;
  alt: string;
  caption?: string;
};

export type WebsiteProject = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: ProjectCategory;
  cover: string;
  technologies: string[];
  year: number | null;
  liveUrl?: string;
  githubUrl?: string;
  projectUrl?: string;
  status: ProjectStatus;
  featured: boolean;
  published: boolean;
  displayOrder: number;
  caseStudy: boolean;
  layout: ProjectLayout;
  overview: string;
  client: string;
  industry: string;
  problem: string;
  solution: string;
  designApproach: string;
  features: string[];
  results: string[];
  screenshots: ProjectScreenshot[];
};

export type DemoCategory =
  | "Business"
  | "Restaurant"
  | "Automotive"
  | "E-commerce"
  | "Portfolio"
  | "Agency"
  | "Hotel"
  | "Personal"
  | "Other";

export type WebsiteDemo = {
  slug: string;
  name: string;
  category: DemoCategory;
  excerpt: string;
  concept: string;
  preview: string;
  features: string[];
  technologies: string[];
  included: string[];
  customization: string[];
  liveUrl?: string;
  startingPrice: number | null;
  currency: string;
  featured: boolean;
};

export type PackageSummary = {
  id: string;
  name: string;
  priceLabel?: string;
  description?: string;
};

export type WebsitePackage = {
  slug: string;
  name: string;
  description: string;
  price: number | null;
  currency: string;
  features: string[];
  limitations: string[];
  recommended: boolean;
  ctaLabel: string;
  deliveryTime: string;
  revisions: string;
  support: string;
  idealFor: string;
};

export type StudioService = {
  slug: string;
  name: string;
  what: string;
  who: string;
  gets: string;
  why: string;
};
