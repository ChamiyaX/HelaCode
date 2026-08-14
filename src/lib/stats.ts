export type PortfolioStatIcon = "none" | "folder" | "calendar" | "users" | "star" | "briefcase";

export type PortfolioStat = {
  id: string;
  key: string;
  label: string;
  value: string;
  suffix: string;
  icon: PortfolioStatIcon;
  enabled: boolean;
  sortOrder: number;
};

export const portfolioStatKeys = ["projects", "experience", "clients", "reviews"] as const;
export type PortfolioStatKey = (typeof portfolioStatKeys)[number];

export const portfolioStatIcons: { id: PortfolioStatIcon; label: string }[] = [
  { id: "none", label: "None" },
  { id: "folder", label: "Folder" },
  { id: "calendar", label: "Calendar" },
  { id: "users", label: "People" },
  { id: "star", label: "Star" },
  { id: "briefcase", label: "Briefcase" },
];

/** Editable defaults — change these from Admin → Portfolio Stats. */
export const defaultPortfolioStats: PortfolioStat[] = [
  {
    id: "projects",
    key: "projects",
    label: "Projects Delivered",
    value: "20",
    suffix: "+",
    icon: "folder",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "experience",
    key: "experience",
    label: "Experience",
    value: "2",
    suffix: "+ Years",
    icon: "calendar",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "clients",
    key: "clients",
    label: "Recurring Clients",
    value: "10",
    suffix: "+",
    icon: "users",
    enabled: true,
    sortOrder: 3,
  },
  {
    id: "reviews",
    key: "reviews",
    label: "Reviews",
    value: "5.0",
    suffix: "★",
    icon: "star",
    enabled: true,
    sortOrder: 4,
  },
];

function asIcon(value: unknown): PortfolioStatIcon {
  const icon = String(value ?? "none");
  return portfolioStatIcons.some((item) => item.id === icon) ? (icon as PortfolioStatIcon) : "none";
}

export function normalizePortfolioStats(input: unknown): PortfolioStat[] {
  const rows = Array.isArray(input) ? input : [];
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const key = String(record.key ?? record.id ?? "").trim();
    if (!key) continue;
    byKey.set(key, record);
  }

  return defaultPortfolioStats
    .map((fallback, index) => {
      const row = byKey.get(fallback.key);
      if (!row) return { ...fallback, sortOrder: index + 1 };
      const label = String(row.label ?? fallback.label).trim() || fallback.label;
      const value = String(row.value ?? fallback.value).trim();
      const suffix = String(row.suffix ?? fallback.suffix);
      const enabled = row.enabled !== false && row.enabled !== "false";
      const sortOrder = Number(row.sortOrder ?? row.sort_order ?? fallback.sortOrder);
      return {
        id: fallback.key,
        key: fallback.key,
        label,
        value,
        suffix,
        icon: asIcon(row.icon),
        enabled,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : index + 1,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
}

export function publicPortfolioStats(input: unknown): PortfolioStat[] {
  return normalizePortfolioStats(input).filter(
    (item) => item.enabled && item.label.trim() && item.value.trim(),
  );
}

export function validatePortfolioStats(input: unknown) {
  const stats = normalizePortfolioStats(input);
  const keys = stats.map((item) => item.key);
  if (new Set(keys).size !== keys.length) {
    return "Each statistic needs a unique key.";
  }
  for (const item of stats) {
    if (!item.label.trim()) return "Every statistic needs a label.";
    if (item.enabled && !item.value.trim()) {
      return `Add a value for “${item.label}”, or turn it off.`;
    }
  }
  return null;
}

export function parseStatNumber(value: string) {
  const match = value.trim().match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const amount = Number(match[0]);
  if (!Number.isFinite(amount)) return null;
  const decimals = match[0].includes(".") ? match[0].split(".")[1]?.length ?? 0 : 0;
  return { amount, decimals, prefix: value.slice(0, value.indexOf(match[0])) };
}
