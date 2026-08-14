export type SkillIconName =
  | "layout"
  | "server"
  | "palette"
  | "app"
  | "database"
  | "sparkles"
  | "cloud"
  | "cpu";

export type SkillItem = {
  id: string;
  name: string;
  category: string;
  icon: SkillIconName;
  description: string;
  featured: boolean;
  order: number;
  visible: boolean;
};

export type SkillCategory = {
  id: string;
  label: string;
  summary: string;
  icon: SkillIconName;
  order: number;
  visible: boolean;
  items: SkillItem[];
};

export const skillCategories: SkillCategory[] = [
  {
    id: "frontend",
    label: "Frontend Development",
    summary: "Interfaces that feel modern, responsive, and clear on every screen.",
    icon: "layout",
    order: 1,
    visible: true,
    items: [
      {
        id: "html-css",
        name: "HTML & CSS",
        category: "frontend",
        icon: "layout",
        description: "Semantic structure and layout systems that hold up on real devices.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "javascript",
        name: "JavaScript",
        category: "frontend",
        icon: "layout",
        description: "Interactive behaviour without turning the interface into noise.",
        featured: false,
        order: 2,
        visible: true,
      },
      {
        id: "typescript",
        name: "TypeScript",
        category: "frontend",
        icon: "layout",
        description: "Typed interfaces so the product stays maintainable as it grows.",
        featured: true,
        order: 3,
        visible: true,
      },
      {
        id: "react",
        name: "React",
        category: "frontend",
        icon: "layout",
        description: "Component-driven UI for websites and web applications.",
        featured: true,
        order: 4,
        visible: true,
      },
      {
        id: "tailwind",
        name: "Tailwind CSS",
        category: "frontend",
        icon: "layout",
        description: "A fast, consistent visual system without a heavy CSS archive.",
        featured: false,
        order: 5,
        visible: true,
      },
      {
        id: "responsive",
        name: "Responsive web design",
        category: "frontend",
        icon: "layout",
        description: "Layouts that stay considered from a phone to a wide desktop.",
        featured: false,
        order: 6,
        visible: true,
      },
    ],
  },
  {
    id: "backend",
    label: "Backend Development",
    summary: "The structure behind a product — logic, services, and data that stay usable.",
    icon: "server",
    order: 2,
    visible: true,
    items: [
      {
        id: "nodejs",
        name: "Node.js",
        category: "backend",
        icon: "server",
        description: "Server-side JavaScript for APIs and application logic.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "python",
        name: "Python",
        category: "backend",
        icon: "server",
        description: "Practical scripting, APIs, and automation where it fits the job.",
        featured: false,
        order: 2,
        visible: true,
      },
      {
        id: "fastapi",
        name: "FastAPI",
        category: "backend",
        icon: "server",
        description: "Lean API services when a Python backend is the right tool.",
        featured: false,
        order: 3,
        visible: true,
      },
    ],
  },
  {
    id: "uiux",
    label: "UI/UX",
    summary: "Clean interfaces focused on usability, clarity, and consistency.",
    icon: "palette",
    order: 3,
    visible: true,
    items: [
      {
        id: "visual-ui",
        name: "Interface design",
        category: "uiux",
        icon: "palette",
        description: "Hierarchy, type, and space that stay clear and consistent.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "ux",
        name: "User experience",
        category: "uiux",
        icon: "palette",
        description: "Clear paths through a product, especially on a small screen.",
        featured: false,
        order: 2,
        visible: true,
      },
    ],
  },
  {
    id: "webapps",
    label: "Web Applications",
    summary: "Taking an idea from a page into a working product people can use.",
    icon: "app",
    order: 4,
    visible: true,
    items: [
      {
        id: "fullstack",
        name: "Full-stack web development",
        category: "webapps",
        icon: "app",
        description: "Design, frontend, and backend held in one build.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "custom-apps",
        name: "Custom web applications",
        category: "webapps",
        icon: "app",
        description: "Tools and product-shaped experiences beyond a marketing site.",
        featured: true,
        order: 2,
        visible: true,
      },
    ],
  },
  {
    id: "data",
    label: "Database & APIs",
    summary: "Connecting the interface to data and services without making a mess.",
    icon: "database",
    order: 5,
    visible: true,
    items: [
      {
        id: "rest",
        name: "REST APIs",
        category: "data",
        icon: "database",
        description: "Integrations that keep data and actions in one experience.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "supabase",
        name: "Supabase",
        category: "data",
        icon: "database",
        description: "Auth, data, and content backends when a hosted Postgres stack fits.",
        featured: false,
        order: 2,
        visible: true,
      },
      {
        id: "firebase",
        name: "Firebase",
        category: "data",
        icon: "database",
        description: "Explored for realtime and hosted app backends.",
        featured: false,
        order: 3,
        visible: true,
      },
      {
        id: "databases",
        name: "Database systems",
        category: "data",
        icon: "database",
        description: "Structuring and connecting records so the product can grow.",
        featured: false,
        order: 4,
        visible: true,
      },
    ],
  },
  {
    id: "ai",
    label: "AI & Automation",
    summary: "Exploring AI, automation, and modern development workflows.",
    icon: "sparkles",
    order: 6,
    visible: true,
    items: [
      {
        id: "ai-assist",
        name: "AI coding assistants",
        category: "ai",
        icon: "sparkles",
        description: "Assistants used to accelerate development, with human review.",
        featured: true,
        order: 1,
        visible: true,
      },
      {
        id: "local-ai",
        name: "Local AI models",
        category: "ai",
        icon: "sparkles",
        description: "Exploring local models for private, offline-friendly workflows.",
        featured: false,
        order: 2,
        visible: true,
      },
      {
        id: "automation",
        name: "Automation",
        category: "ai",
        icon: "sparkles",
        description: "Small systems that remove repetitive work from a product or workflow.",
        featured: false,
        order: 3,
        visible: true,
      },
    ],
  },
  {
    id: "devops",
    label: "DevOps & Deployment",
    summary: "Getting work onto the web and keeping it fast, findable, and reliable.",
    icon: "cloud",
    order: 7,
    visible: true,
    items: [
      {
        id: "git",
        name: "Git & GitHub",
        category: "devops",
        icon: "cloud",
        description: "Versioned work and collaboration on real projects.",
        featured: false,
        order: 1,
        visible: true,
      },
      {
        id: "linux",
        name: "Linux / Ubuntu",
        category: "devops",
        icon: "cloud",
        description: "Comfortable on a server: SSH, VPS, and day-to-day Linux.",
        featured: false,
        order: 2,
        visible: true,
      },
      {
        id: "deploy",
        name: "Cloudflare & Netlify",
        category: "devops",
        icon: "cloud",
        description: "Shipping sites and handling DNS, SSL, and static/edge hosting.",
        featured: true,
        order: 3,
        visible: true,
      },
      {
        id: "docker",
        name: "Docker",
        category: "devops",
        icon: "cloud",
        description: "Used where a containerised setup actually helps the project.",
        featured: false,
        order: 4,
        visible: true,
      },
      {
        id: "perf-seo",
        name: "Performance & SEO",
        category: "devops",
        icon: "cloud",
        description: "Structure, metadata, and a performance budget as part of the build.",
        featured: false,
        order: 5,
        visible: true,
      },
    ],
  },
  {
    id: "iot",
    label: "IoT & Electronics",
    summary: "Hardware and IoT projects alongside my web development work.",
    icon: "cpu",
    order: 8,
    visible: true,
    items: [
      {
        id: "arduino",
        name: "Arduino",
        category: "iot",
        icon: "cpu",
        description: "Embedded sketches and electronics experiments.",
        featured: false,
        order: 1,
        visible: true,
      },
      {
        id: "esp32",
        name: "ESP32",
        category: "iot",
        icon: "cpu",
        description: "Wi-Fi capable boards for small connected projects.",
        featured: true,
        order: 2,
        visible: true,
      },
      {
        id: "iot-leds",
        name: "IoT & LEDs",
        category: "iot",
        icon: "cpu",
        description: "RFID, WS2812B LEDs, and other hardware experiments.",
        featured: false,
        order: 3,
        visible: true,
      },
    ],
  },
];

type CatalogGroup = {
  id: string;
  label: string;
  summary: string;
  items: Array<string | Partial<SkillItem> & { name?: string }>;
};

function asItem(entry: CatalogGroup["items"][number], category: string, order: number): SkillItem | null {
  if (typeof entry === "string") {
    const name = entry.trim();
    if (!name) return null;
    return {
      id: `${category}-${order}`,
      name,
      category,
      icon: "layout",
      description: "",
      featured: false,
      order,
      visible: true,
    };
  }
  const name = entry.name?.trim();
  if (!name || entry.visible === false) return null;
  return {
    id: entry.id ?? `${category}-${order}`,
    name,
    category: entry.category ?? category,
    icon: entry.icon ?? "layout",
    description: entry.description ?? "",
    featured: Boolean(entry.featured),
    order: entry.order ?? order,
    visible: true,
  };
}

/** Merge CMS skill groups with the canonical catalog. CMS wins on copy; catalog fills structure. */
export function presentSkillCategories(catalogGroups?: CatalogGroup[] | null): SkillCategory[] {
  if (!catalogGroups?.length) {
    return skillCategories
      .filter((group) => group.visible)
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.visible).sort((a, b) => a.order - b.order),
      }))
      .sort((a, b) => a.order - b.order);
  }

  const byId = new Map(skillCategories.map((group) => [group.id, group]));
  const byName = new Map(
    skillCategories.flatMap((group) => group.items.map((item) => [item.name.toLowerCase(), item])),
  );

  return catalogGroups
    .map((group, groupIndex) => {
      const base = byId.get(group.id);
      const items = group.items
        .map((entry, index) => {
          const parsed = asItem(entry, group.id, index + 1);
          if (!parsed) return null;
          const known = byName.get(parsed.name.toLowerCase());
          return {
            ...(known ?? parsed),
            ...parsed,
            icon: parsed.icon !== "layout" || !known ? parsed.icon : known.icon,
            description:
              parsed.description &&
              !/feel authored|not assembled|not a product line|curiosity, not/i.test(parsed.description)
                ? parsed.description
                : known?.description || parsed.description || "",
          };
        })
        .filter((item): item is SkillItem => Boolean(item && item.visible))
        .sort((a, b) => a.order - b.order);

      return {
        id: group.id,
        label: group.label || base?.label || group.id,
        summary:
          group.summary &&
          !/not claiming|fake percentage|not a scorecard|secondary practice|not a product line/i.test(
            group.summary,
          )
            ? group.summary
            : base?.summary || group.summary || "",
        icon: base?.icon ?? "layout",
        order: base?.order ?? groupIndex + 1,
        visible: base?.visible !== false,
        items,
      } satisfies SkillCategory;
    })
    .filter((group) => group.visible && group.items.length > 0)
    .sort((a, b) => a.order - b.order);
}

export function skillGroupsFromCatalog() {
  return presentSkillCategories().map((group) => ({
    id: group.id,
    label: group.label,
    summary: group.summary,
    items: group.items.map((item) => item.name),
  }));
}
