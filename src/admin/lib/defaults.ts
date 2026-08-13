import type { StudioService, WebsiteDemo, WebsitePackage, WebsiteProject } from "@/types/content";

export function emptyProject(): WebsiteProject {
  return {
    slug: "",
    title: "",
    excerpt: "",
    category: "Website",
    cover: "",
    technologies: [],
    year: null,
    status: "Concept",
    featured: false,
    published: true,
    displayOrder: 0,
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

export function emptyDemo(): WebsiteDemo {
  return {
    slug: "",
    name: "",
    category: "Business",
    excerpt: "",
    concept: "",
    preview: "",
    features: [],
    technologies: [],
    included: [],
    customization: [],
    startingPrice: null,
    currency: "USD",
    featured: false,
  };
}

export function emptyPackage(): WebsitePackage {
  return {
    slug: "",
    name: "",
    description: "",
    price: null,
    currency: "USD",
    features: [],
    limitations: [],
    recommended: false,
    ctaLabel: "Choose package",
    deliveryTime: "",
    revisions: "",
    support: "",
    idealFor: "",
  };
}

export function emptyService(): StudioService {
  return { slug: "", name: "", what: "", who: "", gets: "", why: "" };
}
