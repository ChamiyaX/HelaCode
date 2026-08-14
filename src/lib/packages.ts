import type { WebsitePackage } from "@/types/content";

/**
 * Package catalog. Prices and timelines are configurable — do not invent them.
 */
export const packages: WebsitePackage[] = [
  {
    slug: "starter",
    name: "Starter",
    description:
      "A clean, professional website for individuals and small businesses.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Choose Starter",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "Individuals, small businesses, and first websites.",
    features: [
      "Custom Website",
      "Responsive Design",
      "Contact Form",
      "SEO Setup",
      "Deployment",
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
      "A custom website designed around your brand, content, and business goals.",
    price: null,
    currency: "USD",
    recommended: true,
    ctaLabel: "Choose Professional",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "Businesses and personal brands that need a complete website.",
    features: [
      "Multi-page Custom Website",
      "Custom UI",
      "Lean Motion",
      "SEO Setup",
      "Contact Form",
      "Deployment",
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
      "A premium custom website with advanced design, animations, and interactions.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Choose Premium",
    deliveryTime: "[Delivery time]",
    revisions: "[Revisions]",
    support: "[Support window]",
    idealFor: "Brands that want a more ambitious custom website.",
    features: [
      "Extended Page Set",
      "Custom UI",
      "Advanced Interactions",
      "Custom Layouts",
      "Priority Collaboration",
      "Post-launch Support",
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
      "Custom websites, web applications, e-commerce, and digital systems built around your requirements.",
    price: null,
    currency: "USD",
    recommended: false,
    ctaLabel: "Start a custom brief",
    deliveryTime: "Scoped together",
    revisions: "Defined in the proposal",
    support: "As agreed",
    idealFor: "Web applications, e-commerce, complex redesigns, and ongoing work.",
    features: [
      "Discovery & Scope",
      "Custom Design & Development",
      "API Integration",
      "Staging & Deployment",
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
