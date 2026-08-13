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
  tagline: "I design and build modern digital experiences.",
  description:
    "HelaCode is the personal technology brand of Chamidu Rathnayake — a web developer and creator who designs and builds websites, web applications, and technology projects.",
  url: resolveSiteUrl(),
  locale: "en_LK",
  ogImage: "/brand/helacode-logo-source.png",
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
