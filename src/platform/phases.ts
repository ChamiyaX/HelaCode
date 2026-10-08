/**
 * Build order. Each phase should land on its own, without rewriting
 * the public site or the existing admin CMS.
 */
export const platformPhases = [
  {
    id: "identity",
    title: "Client accounts and portal shell",
    dependsOn: [],
  },
  {
    id: "onboarding",
    title: "Dynamic questionnaire",
    dependsOn: ["identity"],
  },
  {
    id: "estimate",
    title: "Estimated pricing from answers",
    dependsOn: ["onboarding"],
  },
  {
    id: "quotation",
    title: "Versioned quotations",
    dependsOn: ["estimate"],
  },
  {
    id: "engagement",
    title: "Client project tracking",
    dependsOn: ["quotation"],
  },
  {
    id: "files",
    title: "Private file sharing",
    dependsOn: ["engagement"],
  },
  {
    id: "messages",
    title: "Client and admin messages",
    dependsOn: ["engagement"],
  },
  {
    id: "payments",
    title: "Payment records",
    dependsOn: ["quotation", "engagement"],
  },
] as const;

export type PlatformPhaseId = (typeof platformPhases)[number]["id"];
