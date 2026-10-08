import { isManagedProjectStatus, type ManagedProjectStatus } from "@/lib/projects/statuses";

/**
 * Canonical client journey — matches the HelaCode delivery workflow.
 * Keep titles in sync with milestoneTitleForStatus().
 */
export const portalJourneyStages = [
  { key: "enquiry", title: "Project Enquiry" },
  { key: "quotation", title: "Official Quotation" },
  { key: "advance", title: "Advance Payment" },
  { key: "requirements", title: "Requirements Approved" },
  { key: "ui_design", title: "UI Design" },
  { key: "development", title: "Development" },
  { key: "review", title: "Client Review" },
  { key: "revisions", title: "Revisions" },
  { key: "final_approval", title: "Final Approval" },
  { key: "final_payment", title: "Final Payment" },
  { key: "deployment", title: "Deployment" },
  { key: "handover", title: "Handover" },
  { key: "completed", title: "Project Completed" },
] as const;

export type PortalJourneyKey = (typeof portalJourneyStages)[number]["key"];
export type JourneyPhase = "completed" | "current" | "upcoming";

export type JourneyStep = {
  key: PortalJourneyKey;
  title: string;
  phase: JourneyPhase;
};

const statusToIndex: Partial<Record<ManagedProjectStatus, number>> = {
  onboarding: 0,
  new_enquiry: 0,
  quotation_sent: 1,
  quotation_accepted: 2,
  advance_payment_pending: 2,
  requirements_review: 3,
  ui_design: 4,
  in_progress: 5,
  client_review: 6,
  revisions: 7,
  final_approval: 8,
  final_payment_pending: 9,
  ready_for_launch: 10,
  live: 11,
  completed: portalJourneyStages.length,
  on_hold: 0,
  cancelled: 0,
};

/** Map stored project status / progress to the active journey index. */
export function journeyIndexFromProject(status: string, _progress: number): number {
  if (isManagedProjectStatus(status) && status in statusToIndex) {
    if (status === "completed") return portalJourneyStages.length;
    return statusToIndex[status] ?? 0;
  }
  return 0;
}

export function buildJourneyFromIndex(currentIndex: number): JourneyStep[] {
  const done = currentIndex >= portalJourneyStages.length;
  return portalJourneyStages.map((stage, index) => {
    if (done || index < currentIndex) return { key: stage.key, title: stage.title, phase: "completed" };
    if (index === currentIndex) return { key: stage.key, title: stage.title, phase: "current" };
    return { key: stage.key, title: stage.title, phase: "upcoming" };
  });
}

export function journeyFromMilestones(
  milestones: { title: string; status: string; sortOrder: number }[],
): JourneyStep[] | null {
  const expected = portalJourneyStages.map((stage) => stage.title.toLowerCase());
  const sorted = [...milestones].sort((a, b) => a.sortOrder - b.sortOrder);
  if (sorted.length < portalJourneyStages.length) return null;

  const titles = sorted.slice(0, portalJourneyStages.length).map((item) => item.title.trim().toLowerCase());
  const matches = expected.every((title, index) => titles[index] === title);
  if (!matches) return null;

  const byTitle = new Map(sorted.map((item) => [item.title.trim().toLowerCase(), item]));

  const stages = portalJourneyStages.map((stage) => {
    const row = byTitle.get(stage.title.toLowerCase());
    const status = row?.status ?? "pending";
    return { key: stage.key, title: stage.title, dbStatus: status };
  });

  if (stages.every((stage) => stage.dbStatus === "done")) {
    return stages.map((stage) => ({ key: stage.key, title: stage.title, phase: "completed" as const }));
  }

  let currentAssigned = false;
  return stages.map((stage) => {
    if (stage.dbStatus === "done") {
      return { key: stage.key, title: stage.title, phase: "completed" as const };
    }
    if (!currentAssigned && (stage.dbStatus === "in_progress" || stage.dbStatus === "pending")) {
      currentAssigned = true;
      return { key: stage.key, title: stage.title, phase: "current" as const };
    }
    return { key: stage.key, title: stage.title, phase: "upcoming" as const };
  });
}

export function resolveJourney(input: {
  status: string;
  progress: number;
  milestones: { title: string; status: string; sortOrder: number }[];
  currentMilestone?: string;
}): JourneyStep[] {
  const fromDb = journeyFromMilestones(input.milestones);
  if (fromDb) return fromDb;

  if (input.currentMilestone?.trim()) {
    const index = portalJourneyStages.findIndex(
      (stage) => stage.title.toLowerCase() === input.currentMilestone!.trim().toLowerCase(),
    );
    if (index >= 0) return buildJourneyFromIndex(index);
  }

  return buildJourneyFromIndex(journeyIndexFromProject(input.status, input.progress));
}

export function currentJourneyTitle(steps: JourneyStep[]) {
  const current = steps.find((step) => step.phase === "current");
  if (current) return current.title;
  if (steps.length && steps.every((step) => step.phase === "completed")) return "Project Completed";
  return steps[0]?.title ?? "Project Enquiry";
}
