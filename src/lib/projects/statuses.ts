export const managedProjectStatuses = [
  "onboarding",
  "new_enquiry",
  "quotation_sent",
  "quotation_accepted",
  "advance_payment_pending",
  "requirements_review",
  "ui_design",
  "in_progress",
  "client_review",
  "revisions",
  "final_approval",
  "final_payment_pending",
  "ready_for_launch",
  "live",
  "completed",
  "on_hold",
  "cancelled",
] as const;

export type ManagedProjectStatus = (typeof managedProjectStatuses)[number];

/** Labels shared by the studio console and client-facing copy. */
export const managedProjectStatusLabels: Record<ManagedProjectStatus, string> = {
  onboarding: "Onboarding",
  new_enquiry: "New enquiry",
  quotation_sent: "Quotation sent",
  quotation_accepted: "Quotation accepted",
  advance_payment_pending: "Advance payment pending",
  requirements_review: "Requirements",
  ui_design: "UI design",
  in_progress: "Development",
  client_review: "Client review",
  revisions: "Revisions",
  final_approval: "Final approval",
  final_payment_pending: "Final payment pending",
  ready_for_launch: "Deployment",
  live: "Handover",
  completed: "Completed",
  on_hold: "On hold",
  cancelled: "Cancelled",
};

/** Statuses admins can set after submission (excludes draft onboarding). */
export const adminAssignableStatuses = managedProjectStatuses.filter((status) => status !== "onboarding");

export function isManagedProjectStatus(value: string): value is ManagedProjectStatus {
  return (managedProjectStatuses as readonly string[]).includes(value);
}

/** Default progress suggestion when status changes (admin can override). */
export function suggestedProgressForStatus(status: ManagedProjectStatus): number {
  switch (status) {
    case "onboarding":
      return 0;
    case "new_enquiry":
      return 5;
    case "quotation_sent":
      return 15;
    case "quotation_accepted":
      return 22;
    case "advance_payment_pending":
      return 28;
    case "requirements_review":
      return 35;
    case "ui_design":
      return 42;
    case "in_progress":
      return 55;
    case "client_review":
      return 68;
    case "revisions":
      return 74;
    case "final_approval":
      return 80;
    case "final_payment_pending":
      return 86;
    case "ready_for_launch":
      return 92;
    case "live":
      return 97;
    case "completed":
      return 100;
    case "on_hold":
    case "cancelled":
      return 0;
    default:
      return 0;
  }
}

/**
 * Map project status → portal journey milestone title.
 * Order matches the HelaCode delivery workflow.
 */
export function milestoneTitleForStatus(status: ManagedProjectStatus): string {
  switch (status) {
    case "onboarding":
    case "new_enquiry":
      return "Project Enquiry";
    case "quotation_sent":
      return "Official Quotation";
    case "quotation_accepted":
    case "advance_payment_pending":
      return "Advance Payment";
    case "requirements_review":
      return "Requirements Approved";
    case "ui_design":
      return "UI Design";
    case "in_progress":
      return "Development";
    case "client_review":
      return "Client Review";
    case "revisions":
      return "Revisions";
    case "final_approval":
      return "Final Approval";
    case "final_payment_pending":
      return "Final Payment";
    case "ready_for_launch":
      return "Deployment";
    case "live":
      return "Handover";
    case "completed":
      return "Project Completed";
    case "on_hold":
    case "cancelled":
      return "Project Enquiry";
    default:
      return "Project Enquiry";
  }
}
