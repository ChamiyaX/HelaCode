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
  role: "Web Developer / Creative Developer",
  headline: "Web Developer & Creator behind HelaCode.",
  basedIn: "[City, Country]",
  portrait: "/brand/chamidu.png",
  portraitAlt: "Chamidu Rathnayake, the person behind HelaCode",
  availability: "[Availability — e.g. Open for new website projects]",
  whatIDo:
    "I design and develop modern websites, web applications, and digital products — turning ideas into things people can actually use.",
  careAbout:
    "Work that looks considered, stays practical, and keeps improving. I care about usability, visual strength, and code I can maintain.",
  biography:
    "I’m Chamidu, the person behind HelaCode. I build with technology — websites and web apps first, with AI experiments and electronics never far from the desk. My focus is modern digital experiences that are visually strong, practical, and easy to use.",
} as const;

export const aboutStory = {
  lead: "HelaCode is my name for the work: code, design, technology, and the curiosity to turn an idea into a working product.",
  body: "I don’t just write code. I enjoy the whole path — understanding the idea, shaping the interface, building the system, and shipping something real. I’m constantly exploring better ways to do that, including AI-assisted development where it genuinely speeds up the craft.",
  personal:
    "I learn by making. Some days that is a website. Other days it is an API, a small automation, or an electronics experiment. Gaming and PC hardware sit in the background as personal interests — not the professional identity.",
} as const;

export const beyondWeb = {
  title: "Beyond the Web",
  lead: "Technology for me is not only browsers. I also experiment with electronics and embedded projects — a quieter part of how I learn.",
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
      "Designing and building websites, web applications, and technology experiments under my personal brand.",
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
    body: "Start with an idea. Turn it into a working product. If it isn’t usable, it isn’t finished.",
  },
  {
    title: "Make the interface visually strong.",
    body: "People feel a product before they understand it. Type, space, and motion should earn their place.",
  },
  {
    title: "Keep the code maintainable.",
    body: "Modern tools where they make sense. Clear structure so the product can improve instead of being rewritten.",
  },
  {
    title: "Keep experimenting.",
    body: "Curiosity is part of the craft — new technologies, better workflows, and a habit of shipping the next version.",
  },
] as const;

export const approach = [
  {
    n: "01",
    title: "Discover",
    body: "Understand the idea and what the product actually has to do.",
  },
  {
    n: "02",
    title: "Plan",
    body: "Structure the product and the experience before the build gets precious.",
  },
  {
    n: "03",
    title: "Design",
    body: "Set the visual direction and the interface people will live in.",
  },
  {
    n: "04",
    title: "Build",
    body: "Develop the real thing — pages, logic, and the systems underneath.",
  },
  {
    n: "05",
    title: "Test",
    body: "Improve responsiveness, performance, and reliability until it feels solid.",
  },
  {
    n: "06",
    title: "Launch",
    body: "Deploy, keep it running, and continue improving after it is live.",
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
