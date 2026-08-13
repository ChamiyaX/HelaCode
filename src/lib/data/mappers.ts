import type { AboutContent, Enquiry, EnquiryStatus, SocialLinks } from "@/types/cms";
import type {
  DemoCategory,
  ProjectLayout,
  ProjectStatus,
  StudioService,
  WebsiteDemo,
  WebsitePackage,
  WebsiteProject,
} from "@/types/content";

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
}

export type ProjectRow = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover_url: string;
  technologies: unknown;
  year: number | null;
  live_url: string | null;
  github_url?: string | null;
  project_url?: string | null;
  status?: string | null;
  featured: boolean;
  published?: boolean;
  sort_order?: number;
  case_study: boolean;
  layout: string;
  overview: string;
  client: string;
  industry: string;
  problem: string;
  solution: string;
  design_approach: string;
  features: unknown;
  results: unknown;
  project_images?: { src: string; alt: string; caption: string | null; sort_order: number }[];
};

export type DemoRow = {
  slug: string;
  name: string;
  category: string;
  excerpt: string;
  concept: string;
  preview_url: string;
  features: unknown;
  technologies: unknown;
  included: unknown;
  customization: unknown;
  live_url: string | null;
  starting_price: number | string | null;
  currency: string;
  featured: boolean;
  demo_images?: { src: string; alt: string; caption: string | null; sort_order: number }[];
};

export type PackageRow = {
  slug: string;
  name: string;
  description: string;
  price: number | string | null;
  currency: string;
  features: unknown;
  limitations: unknown;
  recommended: boolean;
  cta_label: string;
  delivery_time: string;
  revisions: string;
  support: string;
  ideal_for: string;
};

export type ServiceRow = {
  slug: string;
  name: string;
  what: string;
  who: string;
  gets: string;
  why: string;
};

export type ProfileRow = {
  name: string;
  role: string;
  headline?: string | null;
  based_in: string;
  portrait_url: string;
  portrait_alt: string;
  availability?: string | null;
  what_i_do: string;
  care_about: string;
  biography: string;
  lead: string;
  body: string;
  personal: string;
  beyond_web_title?: string | null;
  beyond_web_lead?: string | null;
  beyond_web_items?: unknown;
  skill_groups: unknown;
  technologies: unknown;
  experience: unknown;
};

export type EnquiryRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  business: string;
  website_type: string;
  package: string;
  demo: string;
  project: string | null;
  budget: string;
  message: string;
  status: string;
  created_at: string;
};

export function mapProject(row: ProjectRow): WebsiteProject {
  const shots = [...(row.project_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    cover: row.cover_url ?? "",
    technologies: asStringArray(row.technologies),
    year: row.year || null,
    liveUrl: row.live_url || undefined,
    githubUrl: row.github_url || undefined,
    projectUrl: row.project_url || undefined,
    status: (row.status as ProjectStatus) || "Concept",
    featured: row.featured,
    published: row.published !== false,
    displayOrder: row.sort_order ?? 0,
    caseStudy: row.case_study,
    layout: row.layout as ProjectLayout,
    overview: row.overview,
    client: row.client,
    industry: row.industry,
    problem: row.problem,
    solution: row.solution,
    designApproach: row.design_approach,
    features: asStringArray(row.features),
    results: asStringArray(row.results),
    screenshots: shots
      .filter((shot) => shot.src)
      .map((shot) => ({
        src: shot.src,
        alt: shot.alt,
        caption: shot.caption || undefined,
      })),
  };
}

export function mapDemo(row: DemoRow): WebsiteDemo {
  const extras = [...(row.demo_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return {
    slug: row.slug,
    name: row.name,
    category: row.category as DemoCategory,
    excerpt: row.excerpt,
    concept: row.concept,
    preview: row.preview_url || extras[0]?.src || "",
    features: asStringArray(row.features),
    technologies: asStringArray(row.technologies),
    included: asStringArray(row.included),
    customization: asStringArray(row.customization),
    liveUrl: row.live_url || undefined,
    startingPrice: row.starting_price === null || row.starting_price === "" ? null : Number(row.starting_price),
    currency: row.currency,
    featured: row.featured,
  };
}

export function mapPackage(row: PackageRow): WebsitePackage {
  return {
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: row.price === null ? null : Number(row.price),
    currency: row.currency,
    features: asStringArray(row.features),
    limitations: asStringArray(row.limitations),
    recommended: row.recommended,
    ctaLabel: row.cta_label,
    deliveryTime: row.delivery_time,
    revisions: row.revisions,
    support: row.support,
    idealFor: row.ideal_for,
  };
}

export function mapService(row: ServiceRow): StudioService {
  return {
    slug: row.slug,
    name: row.name,
    what: row.what,
    who: row.who,
    gets: row.gets,
    why: row.why,
  };
}

export function mapProfile(row: ProfileRow): AboutContent {
  return {
    name: row.name,
    role: row.role,
    headline: row.headline ?? "",
    basedIn: row.based_in,
    portrait: row.portrait_url,
    portraitAlt: row.portrait_alt,
    availability: row.availability ?? "",
    whatIDo: row.what_i_do,
    careAbout: row.care_about,
    biography: row.biography,
    lead: row.lead,
    body: row.body,
    personal: row.personal,
    beyondWebTitle: row.beyond_web_title || "Beyond the Web",
    beyondWebLead: row.beyond_web_lead ?? "",
    beyondWebItems: asStringArray(row.beyond_web_items),
    skillGroups: Array.isArray(row.skill_groups) ? (row.skill_groups as AboutContent["skillGroups"]) : [],
    technologies: asStringArray(row.technologies),
    experience: Array.isArray(row.experience) ? (row.experience as AboutContent["experience"]) : [],
  };
}

export function mapSocial(rows: { platform: string; url: string }[]): SocialLinks {
  const byPlatform = Object.fromEntries(rows.map((row) => [row.platform, row.url]));
  return {
    facebook: byPlatform.facebook ?? "",
    instagram: byPlatform.instagram ?? "",
    linkedin: byPlatform.linkedin ?? "",
    github: byPlatform.github ?? "",
    whatsapp: byPlatform.whatsapp ?? "",
  };
}

export function mapEnquiry(row: EnquiryRow): Enquiry {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    business: row.business,
    websiteType: row.website_type,
    package: row.package,
    demo: row.demo,
    project: row.project || undefined,
    budget: row.budget,
    message: row.message,
    date: row.created_at,
    status: row.status as EnquiryStatus,
  };
}

export function projectWrite(project: WebsiteProject) {
  return {
    slug: project.slug,
    title: project.title,
    excerpt: project.excerpt,
    category: project.category,
    cover_url: project.cover || "",
    technologies: project.technologies,
    year: project.year || null,
    live_url: project.liveUrl || null,
    github_url: project.githubUrl || null,
    project_url: project.projectUrl || null,
    status: project.status,
    featured: project.featured,
    case_study: project.caseStudy,
    published: project.published !== false,
    sort_order: project.displayOrder ?? 0,
    layout: project.layout,
    overview: project.overview,
    client: project.client,
    industry: project.industry,
    problem: project.problem,
    solution: project.solution,
    design_approach: project.designApproach,
    features: project.features,
    results: project.results,
  };
}

export function demoWrite(demo: WebsiteDemo) {
  return {
    slug: demo.slug,
    name: demo.name,
    category: demo.category,
    excerpt: demo.excerpt,
    concept: demo.concept,
    preview_url: demo.preview,
    features: demo.features,
    technologies: demo.technologies,
    included: demo.included,
    customization: demo.customization,
    live_url: demo.liveUrl || null,
    starting_price: demo.startingPrice,
    currency: demo.currency,
    featured: demo.featured,
    published: true,
  };
}

export function packageWrite(pkg: WebsitePackage) {
  return {
    slug: pkg.slug,
    name: pkg.name,
    description: pkg.description,
    price: pkg.price,
    currency: pkg.currency,
    features: pkg.features,
    limitations: pkg.limitations,
    recommended: pkg.recommended,
    cta_label: pkg.ctaLabel,
    delivery_time: pkg.deliveryTime,
    revisions: pkg.revisions,
    support: pkg.support,
    ideal_for: pkg.idealFor,
    published: true,
  };
}

export function serviceWrite(service: StudioService) {
  return {
    slug: service.slug,
    name: service.name,
    what: service.what,
    who: service.who,
    gets: service.gets,
    why: service.why,
    published: true,
  };
}

export function profileWrite(about: AboutContent) {
  return {
    name: about.name,
    role: about.role,
    headline: about.headline,
    based_in: about.basedIn,
    portrait_url: about.portrait,
    portrait_alt: about.portraitAlt,
    availability: about.availability,
    what_i_do: about.whatIDo,
    care_about: about.careAbout,
    biography: about.biography,
    lead: about.lead,
    body: about.body,
    personal: about.personal,
    beyond_web_title: about.beyondWebTitle,
    beyond_web_lead: about.beyondWebLead,
    beyond_web_items: about.beyondWebItems,
    skill_groups: about.skillGroups,
    technologies: about.technologies,
    experience: about.experience,
  };
}
