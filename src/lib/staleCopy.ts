import { aboutProfile, aboutStory, beyondWeb, experience } from "@/lib/about";
import { packages as packageCatalog } from "@/lib/packages";
import { services as serviceCatalog } from "@/lib/services";
import type { AboutContent } from "@/types/cms";
import type { StudioService, WebsitePackage } from "@/types/content";

/** Exact previous public copy → current catalog wording. CMS wins once those fields are edited. */
const staleText: Record<string, string> = {
  // Web-only positioning (Dec 2026) → websites, web apps and AI chatbots.
  "Web Developer & Creator behind HelaCode.": aboutProfile.headline,
  "Web Developer / Creative Developer": aboutProfile.role,
  "I design and build modern websites, web applications, and digital experiences that are practical, fast, and easy to use.":
    aboutProfile.whatIDo,
  "I’m Chamidu — the person behind HelaCode. I build websites and web applications with a focus on clean design, useful functionality, and a smooth user experience. I enjoy turning ideas into working digital products and learning new technologies through real projects.":
    aboutProfile.biography,
  "HelaCode is my personal brand for the work I do: websites, web apps, and the tools around them.": aboutStory.lead,
  "I design and develop modern websites, web applications, and digital products — turning ideas into things people can actually use.":
    aboutProfile.whatIDo,
  "I’m Chamidu, the person behind HelaCode. I build with technology — websites and web apps first, with AI experiments and electronics never far from the desk. My focus is modern digital experiences that are visually strong, practical, and easy to use.":
    aboutProfile.biography,
  "Work that looks considered, stays practical, and keeps improving. I care about usability, visual strength, and code I can maintain.":
    aboutProfile.careAbout,
  "HelaCode is my name for the work: code, design, technology, and the curiosity to turn an idea into a working product.":
    aboutStory.lead,
  "I don’t just write code. I enjoy the whole path — understanding the idea, shaping the interface, building the system, and shipping something real. I’m constantly exploring better ways to do that, including AI-assisted development where it genuinely speeds up the craft.":
    aboutStory.body,
  "I learn by making. Some days that is a website. Other days it is an API, a small automation, or an electronics experiment. Gaming and PC hardware sit in the background as personal interests — not the professional identity.":
    aboutStory.personal,
  "Beyond the Web": beyondWeb.title,
  "Technology for me is not only browsers. I also experiment with electronics and embedded projects — a quieter part of how I learn.":
    beyondWeb.lead,
  "Designing and building websites, web applications, and technology experiments under my personal brand.":
    experience[0].description,
  "A focused site for a clear offer and a confident first impression — a practical place to begin.":
    packageCatalog[0].description,
  "A full custom marketing website — narrative, structure, and interface built so visitors understand you and know what to do next.":
    packageCatalog[1].description,
  "A flagship digital experience with deeper craft, custom interactions, and room for a more ambitious story.":
    packageCatalog[2].description,
  "A scoped engagement for products, e-commerce, or systems that do not fit a packaged site. We define the work together.":
    packageCatalog[3].description,
  "New businesses, independent professionals, and focused launches.": packageCatalog[0].idealFor,
  "Businesses and personal brands that need a complete digital home.": packageCatalog[1].idealFor,
  "Brands and studios that want a memorable, highly considered presence.": packageCatalog[2].idealFor,
  "Web applications, e-commerce, redesigns of complex sites, and ongoing work.": packageCatalog[3].idealFor,
};

const oldPackageFeatures: Record<string, string[]> = {
  starter: [
    "Compact custom website",
    "Mobile-first responsive build",
    "Contact / inquiry path",
    "Essential SEO metadata",
    "Launch on your domain",
  ],
  professional: [
    "Multi-page custom website",
    "Original visual direction",
    "Thoughtful motion, kept lean",
    "SEO-ready structure",
    "Contact flows designed to convert",
    "Launch and handoff",
  ],
  premium: [
    "Extended page set and art direction",
    "Richer interaction design, within performance budgets",
    "Case-study or demo storytelling layouts",
    "Priority collaboration cadence",
    "Post-launch care window",
  ],
  custom: [
    "Discovery and a written scope",
    "Bespoke design and engineering",
    "Integrations as required",
    "Staging, QA, and handoff",
  ],
};

const oldServiceWhats = new Set([
  "A website designed and built around your idea, your content, and how people should move through it.",
  "A marketing website that explains who you are, what you offer, and why someone should choose you.",
  "An editorial home for selected work — projects, process, and a way to start a conversation.",
  "A storefront with presence — product story, trust, and a checkout path that stays inside the brand.",
  "A single, high-intent page built around one offer, one audience, and one action.",
  "A new visual and structural system for a site that no longer represents you — or no longer works.",
  "A product-shaped experience: tools, dashboards, or client-facing apps designed and built to a brief.",
  "Connecting the site to the systems it needs — content, logic, and services behind the interface.",
  "Wiring the product to external or internal APIs so data and actions stay in one experience.",
  "Structuring and connecting data so the product can store, read, and update what it needs.",
  "Ongoing care after launch: updates, small improvements, and a site that stays fast and secure.",
]);

function normalize(value: string) {
  return value.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
}

const staleLookup = Object.fromEntries(
  Object.entries(staleText).flatMap(([from, to]) => [
    [from, to],
    [normalize(from), to],
  ]),
);

function refresh(value: string) {
  return staleLookup[value] ?? staleLookup[normalize(value)] ?? value;
}

function sameList(a: string[], b: string[]) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export function refreshStaleAbout(about: AboutContent): AboutContent {
  return {
    ...about,
    role: refresh(about.role),
    headline: refresh(about.headline),
    whatIDo: refresh(about.whatIDo),
    careAbout: refresh(about.careAbout),
    biography: refresh(about.biography),
    lead: refresh(about.lead),
    body: refresh(about.body),
    personal: refresh(about.personal),
    beyondWebTitle: refresh(about.beyondWebTitle),
    beyondWebLead: refresh(about.beyondWebLead),
    experience: about.experience.map((item) => ({
      ...item,
      description: refresh(item.description),
    })),
  };
}

export function refreshStalePackages(items: WebsitePackage[]): WebsitePackage[] {
  return items.map((pkg) => {
    const catalog = packageCatalog.find((item) => item.slug === pkg.slug);
    const oldFeatures = oldPackageFeatures[pkg.slug];
    const featuresMatchOld = Boolean(oldFeatures && sameList(pkg.features, oldFeatures));

    return {
      ...pkg,
      description: refresh(pkg.description),
      idealFor: refresh(pkg.idealFor),
      features: featuresMatchOld && catalog ? [...catalog.features] : pkg.features,
    };
  });
}

export function refreshStaleServices(items: StudioService[]): StudioService[] {
  return items.map((service) => {
    const catalog = serviceCatalog.find((item) => item.slug === service.slug);
    if (!catalog) return service;
    if (oldServiceWhats.has(service.what)) {
      return { ...catalog, slug: service.slug, name: service.name };
    }
    return service;
  });
}
