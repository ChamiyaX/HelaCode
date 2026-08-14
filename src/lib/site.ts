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
  tagline: "I design and build modern websites and digital products.",
  description:
    "HelaCode is Chamidu Rathnayake’s personal brand — a web developer who designs and builds websites, web applications, and digital products.",
  url: resolveSiteUrl(),
  locale: "en_LK",
  ogImage: "/brand/helacode-og.png?v=20260814c",
  shareTitle: "HelaCode By CR",
  shareDescription:
    "I design and build modern websites, web applications, and digital products.",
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
