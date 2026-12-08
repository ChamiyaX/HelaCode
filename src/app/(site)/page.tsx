import { HomeHero } from "@/components/home/HomeHero";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeStats } from "@/components/home/HomeStats";
import { HomeSelectedWork } from "@/components/home/HomeSelectedWork";
import { HomeWhatIBuild } from "@/components/home/HomeWhatIBuild";
import { HomeAIChatbot } from "@/components/home/HomeAIChatbot";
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
      <HomeWhatIBuild />
      <HomeAIChatbot />
      <HomeSelectedWork />
      <HomeStats />
      <HomePackages />
      <HomeAbout />
      <AboutSkills />
      <CtaSection
        eyebrow="Let's work together"
        title="Ready to get started?"
        description="Get a free project estimate instantly, or reach out to discuss your requirements."
        ctaLabel="Get a Free Quotation"
        ctaHref="/start"
        showPackagesLink={false}
        secondaryHref="/contact"
        secondaryLabel="Or send a message"
      />
    </main>
  );
}
