import type { StudioService } from "@/types/content";

/**
 * Service catalog — offerings, not claims of past volume.
 * Hide a service by unpublishing it in the admin panel.
 */
export const services: StudioService[] = [
  {
    slug: "ai-chatbot-development",
    name: "AI Chatbots (Helixa AI)",
    what: "AI-powered WhatsApp customer support with Helixa AI, trained on your own business knowledge.",
    who: "Businesses that get the same WhatsApp questions every day, or miss messages when they are busy or offline.",
    gets: "Your WhatsApp Business number connected to an AI assistant, with conversations handed to your team whenever needed.",
    why: "Customers get answers in seconds, and your team only steps in when a person is really needed.",
  },
  {
    slug: "custom-website-development",
    name: "Custom Website Development",
    what: "Responsive websites designed around your brand, content, and goals.",
    who: "Anyone who needs a website that does not look like a template with a logo swapped in.",
    gets: "A custom multi-page site with a clear structure and a way for people to get in touch.",
    why: "Your site should feel like you, and it should be easy to use.",
  },
  {
    slug: "business-websites",
    name: "Business Websites",
    what: "A website that explains who you are, what you offer, and how to reach you.",
    who: "Businesses that need a clear, professional presence online.",
    gets: "Pages for your offer, your work, and inquiries — built to read well on a phone.",
    why: "People decide quickly. Your site should make the next step obvious.",
  },
  {
    slug: "portfolio-websites",
    name: "Portfolio Websites",
    what: "A clean home for selected work, with a simple way to start a conversation.",
    who: "People who sell through the quality of what they show.",
    gets: "Project layouts and a structure that can grow as you add work.",
    why: "The site should present the work clearly — not compete with it.",
  },
  {
    slug: "ecommerce-websites",
    name: "E-commerce Websites",
    what: "A storefront for your products, with a checkout path that stays on-brand.",
    who: "Product brands ready to sell online.",
    gets: "A considered shop experience. The commerce platform is chosen per project.",
    why: "People buy from sites they trust and understand.",
  },
  {
    slug: "landing-pages",
    name: "Landing Pages",
    what: "A single page built around one offer and one action.",
    who: "Campaigns, launches, and focused conversion needs.",
    gets: "A landing page with clear hierarchy and a call to action that is easy to find.",
    why: "A homepage tries to do everything. A landing page does one thing well.",
  },
  {
    slug: "website-redesign",
    name: "Website Redesign",
    what: "A new look and structure for a site that no longer represents you.",
    who: "Anyone with an existing site that feels dated, slow, or confusing.",
    gets: "A redesign that keeps what still works and replaces what does not.",
    why: "An old site quietly weakens every message you send.",
  },
  {
    slug: "custom-web-applications",
    name: "Custom Web Applications",
    what: "Custom web applications built around your workflow and requirements.",
    who: "When the product has to do more than publish pages.",
    gets: "A scoped interface, a working frontend, and a structure that can grow.",
    why: "When the interface is the product, it has to be built on purpose.",
  },
  {
    slug: "backend-integration",
    name: "Backend Integration",
    what: "Connecting your site to the systems it needs — content, logic, and services.",
    who: "Projects that cannot stay as static pages.",
    gets: "A practical backend setup scoped to the product.",
    why: "The interface is only half of a working product.",
  },
  {
    slug: "api-integration",
    name: "API Integration",
    what: "Connecting your product to other services so data and actions stay in one place.",
    who: "Sites and apps that need to talk to other systems.",
    gets: "Clear integrations and a record of what was connected.",
    why: "Those connections should be reliable.",
  },
  {
    slug: "database-integration",
    name: "Database Integration",
    what: "Structuring and connecting data so the product can store and update what it needs.",
    who: "Applications and sites with real content, users, or records.",
    gets: "A sensible data model that matches how the product is used.",
    why: "If the data is messy, the product feels messy.",
  },
  {
    slug: "website-maintenance",
    name: "Website Maintenance",
    what: "Ongoing care after launch: updates, small improvements, and a site that stays fast and secure.",
    who: "Anyone who wants the work looked after once it is live.",
    gets: "A defined care window for content help, updates, and change requests.",
    why: "Websites age. Maintenance keeps the first impression true.",
  },
];

export function getService(slug: string) {
  return services.find((item) => item.slug === slug);
}
