import { PackagesHero } from "@/components/packages/PackagesHero";
import { PackagesIndex } from "@/components/packages/PackagesIndex";
import { PackagesCompare } from "@/components/packages/PackagesCompare";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Packages & Pricing",
  description:
    "Compare HelaCode website packages — Starter, Professional, Premium, and Custom — and request the one that fits.",
  path: "/packages",
});

export default function PackagesPage() {
  return (
    <main id="content" className="flex-1">
      <PackagesHero />
      <PackagesIndex />
      <PackagesCompare />
      <CtaSection
        eyebrow="Ready?"
        title="Let’s build it."
        description="Answer a short brief and follow the estimate, quotation, and delivery in your client portal."
        ctaLabel="Start a project"
        ctaHref="/start"
        showPackagesLink={false}
        secondaryHref="/contact"
        secondaryLabel="Or send a message"
      />
    </main>
  );
}
