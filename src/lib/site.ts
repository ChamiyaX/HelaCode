function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;

  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (productionHost) return `https://${productionHost}`;

  const deploymentHost = process.env.VERCEL_URL?.trim();
  if (deploymentHost) return `https://${deploymentHost}`;

  return "http://localhost:3000";
}

export const siteConfig = {
  name: "HelaCode",
  personName: "Chamidu Rathnayake",
  tagline: "Websites, web apps, and AI chatbots for growing businesses.",
  description:
    "HelaCode builds fast, modern websites, web apps and AI chatbots for Sri Lankan businesses. Creator of Helixa AI, AI-powered WhatsApp customer support.",
  url: resolveSiteUrl(),
  locale: "en_LK",
  /** Helixa AI: the HelaCode WhatsApp AI customer support product. */
  aiChatbotName: "Helixa AI",
  aiChatbotUrl: "https://ai.helacode.lk",
  ogImage: "/brand/helacode-og.png?v=20260814c",
  shareTitle: "HelaCode · Websites, Web Apps & AI Chatbots",
  shareDescription:
    "Websites, web apps and AI chatbots by Chamidu Rathnayake, Sri Lanka. Creator of Helixa AI for WhatsApp customer support.",
  logo: {
    src: "/brand/helacode-official.png",
    alt: "HelaCode",
    width: 906,
    height: 794,
    version: "20260814",
  },
  social: [] as { label: string; href: string; handle: string }[],
  contact: {
    email: "",
  },
  profiles: {
    facebook: "",
    instagram: "",
    linkedin: "",
    github: "",
    whatsapp: "",
  },
  founder: {
    role: "Web Developer / Creative Developer",
    portrait: "/brand/chamidu.png",
  },
} as const;

export type SiteSocial = { label: string; href: string; handle: string };
