import { siteConfig } from "@/lib/site";
import { skillGroupsFromCatalog } from "@/lib/skills";

/**
 * About page content.
 * Bracketed fields are placeholders — fill them in the admin panel.
 * Do not invent facts here.
 */
export type ExperienceEntry = {
  date: string;
  role: string;
  company: string;
  description: string;
};

export type SkillGroup = {
  id: string;
  label: string;
  summary: string;
  items: string[];
};

export type SocialProfile = {
  id: string;
  label: string;
  href: string;
};

export const aboutProfile = {
  name: "Chamidu Rathnayake",
  role: "Web & AI Chatbot Developer",
  headline: "Web & AI Chatbot Developer behind HelaCode.",
  basedIn: "[City, Country]",
  portrait: "/brand/chamidu.png",
  portraitAlt: "Chamidu Rathnayake, the person behind HelaCode",
  availability: "[Availability — e.g. Open for new website projects]",
  whatIDo:
    "I build modern websites, web applications, and AI chatbots that help businesses look professional online, answer customers faster, and turn visitors into enquiries.",
  careAbout:
    "Clean design, useful functionality, and code I can maintain. I care about sites that look good and actually work.",
  biography:
    "I’m Chamidu — the person behind HelaCode. I build websites, web applications, and AI chatbots with a focus on clean design, useful functionality, and a smooth experience for the people who use them. I enjoy turning ideas into working digital products and learning new technologies through real projects.",
} as const;

export const aboutStory = {
  lead: "HelaCode is my brand for the work I do: websites, web apps, and AI chatbots.",
  body: "I like the full process — understanding the idea, designing the interface, building the product, and putting it online. I use modern tools, including AI, when they help me work faster and keep quality high.",
  personal:
    "I learn by building. Some days that is a website. Other days it is an API, a small automation, or a hardware experiment.",
} as const;

export const beyondWeb = {
  title: "Hardware & IoT",
  lead: "Hardware and IoT projects alongside my web development work.",
  items: [
    "Arduino",
    "ESP32",
    "RFID",
    "WS2812B LEDs",
    "IoT",
    "Embedded experiments",
  ],
} as const;

export const skillGroups: SkillGroup[] = skillGroupsFromCatalog();

export const technologies = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Tailwind CSS",
  "Node.js",
  "Python",
  "FastAPI",
  "Supabase",
  "Firebase",
  "REST APIs",
  "Git",
  "GitHub",
  "Linux",
  "Ubuntu",
  "Cloudflare",
  "Netlify",
  "VPS",
  "SSH",
  "Docker",
  "AI coding tools",
  "Local AI models",
  "Arduino",
  "ESP32",
  "IoT",
] as const;

export const experience: ExperienceEntry[] = [
  {
    date: "Present",
    role: "Web Developer & Creator",
    company: "HelaCode",
    description:
      "I design and build websites, web applications, and related projects under HelaCode.",
  },
  {
    date: "[Years]",
    role: "[Role]",
    company: "[Company or project]",
    description: "[What you worked on. Keep it specific and true.]",
  },
];

export const philosophy = [
  {
    title: "Build practical things.",
    body: "Start with the idea. Ship something people can actually use.",
  },
  {
    title: "Keep the interface clear.",
    body: "Type, space, and motion should help people understand the product — not get in the way.",
  },
  {
    title: "Keep the code maintainable.",
    body: "Use modern tools where they help. Keep the structure clear so the product can grow.",
  },
  {
    title: "Keep learning.",
    body: "New tools and better workflows matter — as long as they end in something shipped.",
  },
] as const;

export const approach = [
  {
    n: "01",
    title: "Discover",
    body: "Understand the idea and what the product needs to do.",
  },
  {
    n: "02",
    title: "Plan",
    body: "Structure the pages, features, and user flow before the build.",
  },
  {
    n: "03",
    title: "Design",
    body: "Set the look and the interface people will use.",
  },
  {
    n: "04",
    title: "Build",
    body: "Develop the pages, logic, and systems behind them.",
  },
  {
    n: "05",
    title: "Test",
    body: "Check responsiveness, speed, and reliability.",
  },
  {
    n: "06",
    title: "Launch",
    body: "Put it live and keep improving it after launch.",
  },
] as const;

export function isPlaceholder(value: string) {
  const trimmed = value.trim();
  return !trimmed || (trimmed.startsWith("[") && trimmed.endsWith("]"));
}

export const socialProfiles: SocialProfile[] = [
  {
    id: "facebook",
    label: "Facebook",
    href: siteConfig.profiles.facebook.trim(),
  },
  {
    id: "instagram",
    label: "Instagram",
    href: siteConfig.profiles.instagram.trim(),
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: siteConfig.profiles.linkedin.trim(),
  },
  {
    id: "github",
    label: "GitHub",
    href: siteConfig.profiles.github.trim(),
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: siteConfig.profiles.whatsapp.trim(),
  },
  {
    id: "email",
    label: "Email",
    href: siteConfig.contact.email.trim() ? `mailto:${siteConfig.contact.email}` : "",
  },
];
