import type { DemoCategory, WebsiteDemo } from "@/types/content";

/**
 * Website demos — add real premade sites from the admin panel.
 * Do not invent live work or prices here.
 */
export const demoCategories: DemoCategory[] = [
  "Business",
  "Restaurant",
  "Automotive",
  "E-commerce",
  "Portfolio",
  "Agency",
  "Hotel",
  "Personal",
  "Other",
];

export const demos: WebsiteDemo[] = [];

export function getDemo(slug: string) {
  return demos.find((item) => item.slug === slug);
}

export function getFeaturedDemos() {
  return demos.filter((item) => item.featured);
}

export function formatDemoPrice(demo: WebsiteDemo) {
  if (demo.startingPrice === null || demo.startingPrice === 0) {
    return "On request";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: demo.currency,
    maximumFractionDigits: 0,
  }).format(demo.startingPrice);
}
