import { HomeHero } from "@/components/home/HomeHero";
import { HomeAbout } from "@/components/home/HomeAbout";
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
      <HomeSelectedWork />
      <HomeWhatIBuild />
      <AboutSkills />
      <HomePackages />
      <CtaSection
        eyebrow="Let’s work together"
        title="Ready to start?"
        description="Tell me what you need. I’ll come back with a clear next step."
        ctaLabel="Let’s Talk"
        ctaHref="/contact"
        showPackagesLink={false}
      />
    </main>
  );
}
