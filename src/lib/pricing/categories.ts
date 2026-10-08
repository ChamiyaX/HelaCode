export const pricingCategories = [
  "base",
  "feature",
  "product",
  "booking",
  "content",
  "hosting",
  "pages",
  "other",
] as const;

export type PricingCategory = (typeof pricingCategories)[number];

export const pricingCategoryLabels: Record<PricingCategory, string> = {
  base: "Base",
  feature: "Feature",
  product: "Product",
  booking: "Booking",
  content: "Content",
  hosting: "Hosting",
  pages: "Pages",
  other: "Other",
};

export const pricingRuleTypeLabels = {
  base: "Base",
  add: "Add-on",
  custom: "Custom quote",
} as const;

export function isPricingCategory(value: string): value is PricingCategory {
  return (pricingCategories as readonly string[]).includes(value);
}

export function categoryFromCode(code: string | null | undefined, ruleKind: string): PricingCategory {
  const key = (code ?? "").trim();
  if (key.startsWith("base_")) return "base";
  if (key.startsWith("feature_")) return "feature";
  if (key.startsWith("products_")) return "product";
  if (key.startsWith("booking_")) return "booking";
  if (key.startsWith("add_content")) return "content";
  if (key.startsWith("add_business_email")) return "hosting";
  if (key.startsWith("pages_") || key.startsWith("extra_page")) return "pages";
  if (ruleKind === "base") return "base";
  return "other";
}
