import type { ManagedProjectStatus } from "@/lib/projects/statuses";

/**
 * One voice for the delivery journey.
 * `client` is what the portal explains. `studio` is the next operating step.
 */
export type StageGuide = {
  client: string;
  clientNeed: string;
  studio: string;
};

export const stageGuide: Record<ManagedProjectStatus, StageGuide> = {
  onboarding: {
    client: "Your brief is still in progress.",
    clientNeed: "Finish and submit the project brief.",
    studio: "Waiting for the client to submit the brief.",
  },
  new_enquiry: {
    client: "HelaCode has your brief and is preparing an official quotation.",
    clientNeed: "Nothing required yet. You can upload logos and content whenever you are ready.",
    studio: "Review the brief, then create and send the quotation.",
  },
  quotation_sent: {
    client: "Your official quotation is ready to review.",
    clientNeed: "Confirm the quotation with HelaCode, or request the changes you need.",
    studio: "Waiting for the client. When they confirm, open the quotation and mark it accepted.",
  },
  quotation_accepted: {
    client: "The quotation is accepted. The next step is the advance payment.",
    clientNeed: "Arrange the advance. HelaCode will confirm it here once it is received.",
    studio: "Record the advance when it arrives. Do not mark it paid until the money is in.",
  },
  advance_payment_pending: {
    client: "The project is waiting on the advance payment before work begins.",
    clientNeed: "Complete the advance. Work starts after HelaCode confirms it.",
    studio: "Record a paid or partial advance to move into requirements.",
  },
  requirements_review: {
    client: "The advance is confirmed. HelaCode is locking the requirements before design.",
    clientNeed: "Upload any logos, copy, or images that are still missing.",
    studio: "Confirm the brief, then move the project into UI design.",
  },
  ui_design: {
    client: "The interface is being designed. Previews will appear in Files.",
    clientNeed: "Review the design files and reply in Messages.",
    studio: "Share design previews, then start development when the direction is agreed.",
  },
  in_progress: {
    client: "Your website is in development.",
    clientNeed: "Nothing required right now. We’ll ask when a review is ready.",
    studio: "Build the agreed scope, then send it for client review.",
  },
  client_review: {
    client: "A review build is ready for you.",
    clientNeed: "Check the work and tell us what should change, or approve it.",
    studio: "Open revisions if changes are needed, or move to final approval.",
  },
  revisions: {
    client: "HelaCode is working through your revision notes.",
    clientNeed: "Send any remaining notes in Messages so this round stays clear.",
    studio: "Apply the notes, then send the project back for review or to final approval.",
  },
  final_approval: {
    client: "This is the version proposed for launch.",
    clientNeed: "Confirm in Messages that this version is ready to launch.",
    studio: "Once the client confirms, request the final payment.",
  },
  final_payment_pending: {
    client: "Final payment is the last step before deployment and handover.",
    clientNeed: "Complete the final payment. Launch follows once it is confirmed.",
    studio: "Record a paid or partial final payment to move into deployment.",
  },
  ready_for_launch: {
    client: "Final payment is confirmed. HelaCode is deploying your site.",
    clientNeed: "Nothing required unless we ask for a domain or hosting detail.",
    studio: "Deploy, then mark handover when the live site and files are ready.",
  },
  live: {
    client: "Your site is live. Handover files and access notes are in Files.",
    clientNeed: "Download the handover files and keep your login details somewhere safe.",
    studio: "Confirm the client has the files, then mark the project completed.",
  },
  completed: {
    client: "This project is complete.",
    clientNeed: "Nothing further is required.",
    studio: "Closed. Reopen only if a new engagement is agreed.",
  },
  on_hold: {
    client: "This project is paused. Your files, quotation, and messages stay available.",
    clientNeed: "Message HelaCode when you are ready to continue.",
    studio: "Resume by setting the stage you are returning to.",
  },
  cancelled: {
    client: "This project has been cancelled. Earlier files remain available to you.",
    clientNeed: "Contact HelaCode if you want to start again.",
    studio: "Closed. Do not advance the delivery stages.",
  },
};

export type StudioMove = {
  status: ManagedProjectStatus;
  label: string;
};

/** Safe forward moves. Payment stages stay gated on a recorded payment. */
export function studioMoves(status: ManagedProjectStatus): StudioMove[] {
  switch (status) {
    case "new_enquiry":
      return [{ status: "quotation_sent", label: "Quotation sent" }];
    case "requirements_review":
      return [{ status: "ui_design", label: "Start UI design" }];
    case "ui_design":
      return [{ status: "in_progress", label: "Start development" }];
    case "in_progress":
      return [{ status: "client_review", label: "Send for review" }];
    case "client_review":
      return [
        { status: "revisions", label: "Open revisions" },
        { status: "final_approval", label: "Final approval" },
      ];
    case "revisions":
      return [
        { status: "client_review", label: "Back to review" },
        { status: "final_approval", label: "Final approval" },
      ];
    case "final_approval":
      return [{ status: "final_payment_pending", label: "Request final payment" }];
    case "ready_for_launch":
      return [{ status: "live", label: "Mark handover" }];
    case "live":
      return [{ status: "completed", label: "Mark completed" }];
    default:
      return [];
  }
}
