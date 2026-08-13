import type { StudioService } from "@/types/content";

/**
 * Service catalog — offerings, not claims of past volume.
 * Hide a service by unpublishing it in the admin panel.
 */
export const services: StudioService[] = [
  {
    slug: "custom-website-development",
    name: "Custom Website Development",
    what: "A website designed and built around your idea, your content, and how people should move through it.",
    who: "Anyone who needs a digital home that does not look like a theme with a logo swapped in.",
    gets: "A custom multi-page site with a clear structure, a strong first impression, and a path to get in touch.",
    why: "If the site is the first handshake, it should feel like you — not like everyone else.",
  },
  {
    slug: "business-websites",
    name: "Business Websites",
    what: "A marketing website that explains who you are, what you offer, and why someone should choose you.",
    who: "Businesses that need a credible presence online.",
    gets: "Pages for the offer, the work, and inquiry — built to be clear on a phone first.",
    why: "People decide if you are serious in seconds. The site should do that work before you ever speak.",
  },
  {
    slug: "portfolio-websites",
    name: "Portfolio Websites",
    what: "An editorial home for selected work — projects, process, and a way to start a conversation.",
    who: "People and studios who sell through the quality of what they show.",
    gets: "Project layouts, a structure that can grow, and presentation that lets the work breathe.",
    why: "The frame is part of the work. A weak site makes strong projects look ordinary.",
  },
  {
    slug: "ecommerce-websites",
    name: "E-commerce Websites",
    what: "A storefront with presence — product story, trust, and a checkout path that stays inside the brand.",
    who: "Product brands ready to sell online without looking like a generic shop.",
    gets: "A considered storefront experience. The commerce platform is scoped per project.",
    why: "People do not buy from sites they do not trust. Clarity is part of the sale.",
  },
  {
    slug: "landing-pages",
    name: "Landing Pages",
    what: "A single, high-intent page built around one offer, one audience, and one action.",
    who: "Campaigns, launches, and focused conversion needs.",
    gets: "A crafted landing page with hierarchy, proof, and a call to action that is hard to miss.",
    why: "A homepage tries to do everything. A landing page does one thing well.",
  },
  {
    slug: "website-redesign",
    name: "Website Redesign",
    what: "A new visual and structural system for a site that no longer represents you — or no longer works.",
    who: "Anyone with an existing site that feels dated, slow, or confusing.",
    gets: "A redesign that keeps what still works, replaces what does not, and launches with a cleaner foundation.",
    why: "A tired site quietly taxes every message you send.",
  },
  {
    slug: "custom-web-applications",
    name: "Custom Web Applications",
    what: "A product-shaped experience: tools, dashboards, or client-facing apps designed and built to a brief.",
    who: "When the website has to do more than publish pages.",
    gets: "Scoped UX, a working frontend, and structure that can be extended without starting over.",
    why: "When the interface is the product, templates fail. It has to be built on purpose.",
  },
  {
    slug: "backend-integration",
    name: "Backend Integration",
    what: "Connecting the site to the systems it needs — content, logic, and services behind the interface.",
    who: "Projects that cannot stay as static pages.",
    gets: "A practical backend setup scoped to the product, not a generic stack for its own sake.",
    why: "The interface is only half of a working product.",
  },
  {
    slug: "api-integration",
    name: "API Integration",
    what: "Wiring the product to external or internal APIs so data and actions stay in one experience.",
    who: "Sites and apps that need to talk to other services.",
    gets: "Clear integration, error-aware flows, and documentation of what was connected.",
    why: "Most modern products are conversations between systems. Those conversations should be reliable.",
  },
  {
    slug: "database-integration",
    name: "Database Integration",
    what: "Structuring and connecting data so the product can store, read, and update what it needs.",
    who: "Applications and sites with real content, users, or records.",
    gets: "A sensible data model and integration that matches how the product is used.",
    why: "If the data is messy, the product feels messy — no matter how it looks.",
  },
  {
    slug: "website-maintenance",
    name: "Website Maintenance",
    what: "Ongoing care after launch: updates, small improvements, and a site that stays fast and secure.",
    who: "Anyone who wants the work looked after once it is live.",
    gets: "A defined care window — content help, updates, and a calm place to request changes.",
    why: "Websites age. Maintenance is how the first impression stays true.",
  },
];

export function getService(slug: string) {
  return services.find((item) => item.slug === slug);
}
