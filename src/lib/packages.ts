import type { WebsitePackage } from "@/types/content";

/**
 * Package catalog. Prices and timelines are configurable — do not invent them.
 */
export const packages: WebsitePackage[] = [
  {
    slug: "starter",
    name: "Starter",
    description:
      "A focused site for a clear offer and a confident first impression — a practical place to begin.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Choose Starter",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "New businesses, independent professionals, and focused launches.",
    features: [
      "Compact custom website",
      "Mobile-first responsive build",
      "Contact / inquiry path",
      "Essential SEO metadata",
      "Launch on your domain",
    ],
    limitations: [
      "No e-commerce or customer accounts",
      "No custom application logic",
      "Scope confirmed before build",
    ],
  },
  {
    slug: "professional",
    name: "Professional",
    description:
      "A full custom marketing website — narrative, structure, and interface built so visitors understand you and know what to do next.",
    price: null,
    currency: "USD",
    recommended: true,
    ctaLabel: "Choose Professional",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "Businesses and personal brands that need a complete digital home.",
    features: [
      "Multi-page custom website",
      "Original visual direction",
      "Thoughtful motion, kept lean",
      "SEO-ready structure",
      "Contact flows designed to convert",
      "Launch and handoff",
    ],
    limitations: [
      "Advanced app features scoped separately",
      "Photography and copywriting scoped separately",
    ],
  },
  {
    slug: "premium",
    name: "Premium",
    description:
      "A flagship digital experience with deeper craft, custom interactions, and room for a more ambitious story.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Choose Premium",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "Brands and studios that want a memorable, highly considered presence.",
    features: [
      "Extended page set and art direction",
      "Richer interaction design, within performance budgets",
      "Case-study or demo storytelling layouts",
      "Priority collaboration cadence",
      "Post-launch care window",
    ],
    limitations: [
      "Large platforms and native apps scoped as Custom",
      "Ongoing retainers billed separately",
    ],
  },
  {
    slug: "custom",
    name: "Custom",
    description:
      "A scoped engagement for products, e-commerce, or systems that do not fit a packaged site. We define the work together.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Start a custom brief",
    deliveryTime: "Scoped together",
    revisions: "Defined in the proposal",
    support: "As agreed",
    idealFor: "Web applications, e-commerce, redesigns of complex sites, and ongoing work.",
    features: [
      "Discovery and a written scope",
      "Bespoke design and engineering",
      "Integrations as required",
      "Staging, QA, and handoff",
    ],
    limitations: [
      "Timeline and investment confirmed after discovery",
    ],
  },
];

export function getPackage(slug: string) {
  return packages.find((item) => item.slug === slug);
}

export function formatPackagePrice(pkg: WebsitePackage) {
  if (pkg.price === null || pkg.price === 0) {
    return "On request";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: pkg.currency,
    maximumFractionDigits: 0,
  }).format(pkg.price);
}
