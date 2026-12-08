import { AboutHero } from "@/components/about/AboutHero";
import { AboutIntro } from "@/components/about/AboutIntro";
import { AboutStory } from "@/components/about/AboutStory";
import { AboutBeyond } from "@/components/about/AboutBeyond";
import { AboutApproach } from "@/components/about/AboutApproach";
import { AboutSkills } from "@/components/about/AboutSkills";
import { AboutExperience } from "@/components/about/AboutExperience";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "About",
  description:
    "Meet Chamidu Rathnayake — the developer behind HelaCode, building websites, web apps, and AI chatbots.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main id="content" className="flex-1">
      <AboutHero />
      <AboutIntro />
      <AboutStory />
      <AboutBeyond />
      <AboutApproach />
      <AboutSkills />
      <AboutExperience />
      <CtaSection
        eyebrow="What I’ve built"
        title="See the work."
        description="Projects and website demos — then, if you need something like them, we can talk about what I can build for you."
        ctaLabel="View my work"
        ctaHref="/work"
        showPackagesLink={false}
      />
    </main>
  );
}
