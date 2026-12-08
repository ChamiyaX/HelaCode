import { ServicesHero } from "@/components/services/ServicesHero";
import { ServicesCatalog } from "@/components/services/ServicesCatalog";
import { HomeAIChatbot } from "@/components/home/HomeAIChatbot";
import { HomeProcess } from "@/components/home/HomeProcess";
import { CtaSection } from "@/components/ui/CtaSection";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Services",
  description:
    "AI chatbots, custom websites, e-commerce, landing pages, web applications, and integrations from HelaCode.",
  path: "/services",
});

export default function ServicesPage() {
  return (
    <main id="content" className="flex-1">
      <ServicesHero />
      <ServicesCatalog />
      <HomeAIChatbot />
      <HomeProcess />
      <CtaSection
        eyebrow="Choose how you want to start"
        title="Clear packages. Room to go custom."
        description="Starter, Professional, Premium, or a custom build around your requirements."
        ctaLabel="See packages"
        ctaHref="/packages"
        showPackagesLink={false}
      />
    </main>
  );
}
