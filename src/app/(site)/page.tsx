import { HomeHero } from "@/components/home/HomeHero";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeStats } from "@/components/home/HomeStats";
import { HomeSelectedWork } from "@/components/home/HomeSelectedWork";
import { HomeWhatIBuild } from "@/components/home/HomeWhatIBuild";
import { AboutSkills } from "@/components/about/AboutSkills";
import { HomePackages } from "@/components/home/HomePackages";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata = createMetadata({
  title: siteConfig.name,
  description: siteConfig.description,
  path: "/",
});

export default function HomePage() {
  return (
    <main id="content" className="flex-1">
      <HomeHero />
      <HomeAbout />
      <HomeStats />
      <HomeSelectedWork />
      <HomeWhatIBuild />
      <AboutSkills />
      <HomePackages />
      <CtaSection
        eyebrow="Let’s work together"
        title="Have a project in mind?"
        description="Start a guided brief, see an estimate, and follow the work in your client portal."
        ctaLabel="Start a project"
        ctaHref="/start"
        showPackagesLink={false}
        secondaryHref="/contact"
        secondaryLabel="Or send a message"
      />
    </main>
  );
}
