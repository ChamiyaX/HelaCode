import type { JourneyStep } from "@/lib/portal/journey";
import type { ProjectPaymentSummary } from "@/lib/payments/types";
import { stageGuide } from "@/lib/projects/stage-guide";
import { isManagedProjectStatus } from "@/lib/projects/statuses";

export type PortalActionKind =
  | "quotation_approval"
  | "advance_payment"
  | "content_required"
  | "design_approval"
  | "revision_feedback"
  | "final_payment"
  | "review_messages";

export type PortalAction = {
  id: string;
  kind: PortalActionKind;
  title: string;
  detail: string;
  href: string;
  cta: string;
  urgency: "high" | "medium" | "low";
};

export type PortalActionInput = {
  statusKey: string;
  journey: JourneyStep[];
  quotations: { id: string; statusKey: string; number: string }[];
  paymentSummary: ProjectPaymentSummary;
  hasRequirements: boolean;
  unreadFromStudio: number;
};

/**
 * Derive clear client to-dos from project + quotation + payment state.
 * Keep copy plain-language for non-technical clients.
 */
export function buildPortalActions(input: PortalActionInput): PortalAction[] {
  const actions: PortalAction[] = [];
  const latest = input.quotations[0];
  const current = input.journey.find((step) => step.phase === "current");

  if (latest && ["sent", "viewed"].includes(latest.statusKey)) {
    actions.push({
      id: "quote-approve",
      kind: "quotation_approval",
      title: "Quotation awaiting approval",
      detail: `Please review quotation ${latest.number}. Message HelaCode to confirm it, or request changes.`,
      href: `/portal/quotations/${latest.id}`,
      cta: "Review quotation",
      urgency: "high",
    });
  }

  if (latest && latest.statusKey === "change_requested") {
    actions.push({
      id: "quote-revising",
      kind: "quotation_approval",
      title: "Quotation update in progress",
      detail: `HelaCode is revising ${latest.number}. You’ll be asked to review the next version here.`,
      href: `/portal/quotations/${latest.id}`,
      cta: "View quotation",
      urgency: "medium",
    });
  }

  if (
    input.statusKey === "advance_payment_pending" ||
    input.statusKey === "quotation_accepted" ||
    (current?.key === "advance" && input.paymentSummary.status !== "PAID")
  ) {
    actions.push({
      id: "advance-pay",
      kind: "advance_payment",
      title: "Advance payment pending",
      detail:
        "Once your advance is received, HelaCode will confirm it here and start the next stage of your project.",
      href: "/portal/project/payments",
      cta: "View payments",
      urgency: "high",
    });
  }

  if (input.statusKey === "final_payment_pending") {
    actions.push({
      id: "final-pay",
      kind: "final_payment",
      title: "Final payment pending",
      detail: "Your project is nearly ready. Final payment unlocks deployment and handover.",
      href: "/portal/project/payments",
      cta: "View payments",
      urgency: "high",
    });
  }

  if (input.statusKey === "ui_design" || current?.key === "ui_design") {
    actions.push({
      id: "design-approve",
      kind: "design_approval",
      title: "Design approval required",
      detail: "Review the design files shared with you and send feedback in Messages.",
      href: "/portal/project/files",
      cta: "Open files",
      urgency: "medium",
    });
  }

  if (input.statusKey === "client_review" || current?.key === "review") {
    actions.push({
      id: "client-review",
      kind: "design_approval",
      title: "Your review is needed",
      detail: "Please check the latest work and tell us if anything should change.",
      href: "/portal/project/messages",
      cta: "Send feedback",
      urgency: "medium",
    });
  }

  if (input.statusKey === "final_approval" || current?.key === "final_approval") {
    actions.push({
      id: "final-approval",
      kind: "design_approval",
      title: "Final approval needed",
      detail: "Confirm in Messages that this version is the one to launch.",
      href: "/portal/project/messages",
      cta: "Confirm in messages",
      urgency: "high",
    });
  }

  if (input.statusKey === "live" || current?.key === "handover") {
    actions.push({
      id: "handover-files",
      kind: "content_required",
      title: "Handover is ready",
      detail: "Download your files and keep access notes somewhere safe.",
      href: "/portal/project/files",
      cta: "Open handover files",
      urgency: "medium",
    });
  }

  if (input.statusKey === "on_hold") {
    actions.push({
      id: "on-hold",
      kind: "review_messages",
      title: "Project on hold",
      detail: "Message HelaCode when you want to continue. Nothing else is waiting on you.",
      href: "/portal/project/messages",
      cta: "Send a message",
      urgency: "low",
    });
  }

  if (input.statusKey === "revisions" || current?.key === "revisions") {
    actions.push({
      id: "revision-feedback",
      kind: "revision_feedback",
      title: "Revision feedback required",
      detail: "Share clear notes on what to adjust so we can finish this round quickly.",
      href: "/portal/project/messages",
      cta: "Send revision notes",
      urgency: "high",
    });
  }

  if (
    (input.statusKey === "requirements_review" || current?.key === "requirements") &&
    !input.hasRequirements
  ) {
    actions.push({
      id: "content-required",
      kind: "content_required",
      title: "Content required",
      detail: "Upload logos, text, or images so we can continue building your site.",
      href: "/portal/project/files",
      cta: "Upload files",
      urgency: "medium",
    });
  }

  if (
    input.statusKey === "new_enquiry" ||
    (input.statusKey === "requirements_review" && input.hasRequirements)
  ) {
    // Soft nudge: content still welcome during early stages
    if (input.statusKey === "new_enquiry") {
      actions.push({
        id: "early-content",
        kind: "content_required",
        title: "Share your content anytime",
        detail: "You can upload logos, photos, and documents while we review your brief.",
        href: "/portal/project/files",
        cta: "Upload files",
        urgency: "low",
      });
    }
  }

  if (input.unreadFromStudio > 0) {
    actions.push({
      id: "unread-messages",
      kind: "review_messages",
      title: "New message from HelaCode",
      detail:
        input.unreadFromStudio === 1
          ? "You have 1 unread message."
          : `You have ${input.unreadFromStudio} unread messages.`,
      href: "/portal/project/messages",
      cta: "Open messages",
      urgency: "medium",
    });
  }

  const rank = { high: 0, medium: 1, low: 2 } as const;
  return actions.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
}

export function portalHappeningCopy(input: {
  displayStatus: string;
  statusKey: string;
  actions: PortalAction[];
}) {
  const guide = isManagedProjectStatus(input.statusKey) ? stageGuide[input.statusKey] : null;
  const happening = guide?.client ?? `Your project is at “${input.displayStatus}”.`;
  const fallbackNeed =
    guide?.clientNeed ?? "Nothing needed from you right now. We’ll update you here when there is.";
  return {
    happening,
    needToDo: input.actions[0]?.title ?? fallbackNeed,
  };
}
