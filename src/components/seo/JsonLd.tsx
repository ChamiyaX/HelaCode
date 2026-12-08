import { siteConfig } from "@/lib/site";

export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteConfig.url}/#person`,
        name: siteConfig.personName,
        url: siteConfig.url,
        image: `${siteConfig.url}${siteConfig.founder.portrait}`,
        jobTitle: siteConfig.founder.role,
        description: siteConfig.description,
        worksFor: { "@id": `${siteConfig.url}/#business` },
        brand: {
          "@type": "Brand",
          name: siteConfig.name,
        },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${siteConfig.url}/#business`,
        name: siteConfig.name,
        alternateName: `${siteConfig.name} by ${siteConfig.personName}`,
        url: siteConfig.url,
        logo: `${siteConfig.url}${siteConfig.logo.src}`,
        image: `${siteConfig.url}${siteConfig.logo.src}`,
        description: siteConfig.description,
        founder: { "@id": `${siteConfig.url}/#person` },
        areaServed: { "@type": "Country", name: "Sri Lanka" },
        address: { "@type": "PostalAddress", addressCountry: "LK" },
        knowsAbout: ["Web development", "Web applications", "AI chatbots", "WhatsApp customer support"],
        makesOffer: { "@id": `${siteConfig.aiChatbotUrl}/#app` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteConfig.aiChatbotUrl}/#app`,
        name: siteConfig.aiChatbotName,
        url: siteConfig.aiChatbotUrl,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description:
          "AI-powered WhatsApp customer support: connect your WhatsApp Business number, train an assistant on your own knowledge, and hand conversations to your team.",
        creator: { "@id": `${siteConfig.url}/#business` },
      },
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url}/#website`,
        url: siteConfig.url,
        name: siteConfig.name,
        alternateName: `${siteConfig.name} by ${siteConfig.personName}`,
        description: siteConfig.description,
        publisher: { "@id": `${siteConfig.url}/#business` },
        inLanguage: "en",
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
