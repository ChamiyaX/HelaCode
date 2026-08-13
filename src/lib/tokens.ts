export const colors = {
  obsidian: "#0D0B0E",
  graphite: "#151217",
  elevated: "#1D181C",
  maroon: "#8B1E3F",
  crimson: "#B52A50",
  gold: "#D9A441",
  goldBright: "#F2C15E",
  soft: "#F7F3EE",
  cool: "#B7ADB2",
  muted: "#756B72",
  emerald: "#22C55E",
} as const;

export const typography = {
  display: {
    family: "var(--font-display)",
    weights: [600, 700] as const,
  },
  body: {
    family: "var(--font-body)",
    weights: [400, 500, 600] as const,
  },
  mono: {
    family: "var(--font-mono)",
    weights: [400, 500] as const,
  },
} as const;

export const spacing = {
  sectionY: {
    mobile: "4.5rem",
    tablet: "6rem",
    desktop: "8rem",
  },
  gutter: {
    mobile: "1.25rem",
    tablet: "2rem",
    desktop: "2.5rem",
  },
  maxWidth: "80rem",
  maxWidthNarrow: "46rem",
} as const;

export const radii = {
  sm: "4px",
  md: "8px",
  lg: "16px",
  xl: "24px",
  full: "9999px",
} as const;

export const shadows = {
  soft: "0 12px 40px -24px rgb(13 11 14 / 0.7)",
  lift: "0 18px 48px -28px rgb(139 30 63 / 0.28)",
  glow: "0 12px 36px -20px rgb(217 164 65 / 0.18)",
} as const;

export const durations = {
  instant: 0.12,
  fast: 0.2,
  base: 0.45,
  slow: 0.75,
  cinematic: 1.15,
} as const;

export const durationsMs = {
  instant: 120,
  fast: 200,
  base: 450,
  slow: 750,
  cinematic: 1150,
} as const;

export const easings = {
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  emphasized: [0.22, 1, 0.36, 1] as const,
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1440,
} as const;

export type BrandColor = keyof typeof colors;
