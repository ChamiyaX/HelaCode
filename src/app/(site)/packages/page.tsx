import { PackagesHero } from "@/components/packages/PackagesHero";
import { PackagesIndex } from "@/components/packages/PackagesIndex";
import { PackagesCompare } from "@/components/packages/PackagesCompare";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Packages",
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
        description="Tell me about the brand and the job the website has to do. I will recommend a starting point if you are unsure."
        ctaLabel="Let’s Talk"
        ctaHref="/contact"
        showPackagesLink={false}
      />
    </main>
  );
}
