import { Suspense } from "react";
import { WorkHero } from "@/components/work/WorkHero";
import { WorkExplorer } from "@/components/work/WorkExplorer";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "My Works",
  description:
    "A selection of websites and digital projects by Chamidu Rathnayake.",
  path: "/work",
});

export default function WorkPage() {
  return (
    <main id="content" className="flex-1">
      <WorkHero />
      <Suspense fallback={<p className="mx-auto max-w-6xl px-6 py-16 text-cool">Loading work…</p>}>
        <WorkExplorer />
      </Suspense>
      <CtaSection
        eyebrow="Need something like this?"
        title="Here is what I can build for you."
        description="If a project or demo here is close to what you need, the next step is choosing the kind of work — then a starting package."
        ctaLabel="See services"
        ctaHref="/services"
        showPackagesLink={false}
      />
    </main>
  );
}
