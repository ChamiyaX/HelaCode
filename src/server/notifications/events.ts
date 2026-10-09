import { notifyAdmins, notifyClient } from "@/server/notifications/emit";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { createServiceClient } from "@/lib/supabase/service";
import { projectSubmittedEmail, projectSubmittedStudioEmail } from "@/server/notifications/email-templates";

/** Notification helpers used beside activity logging. Project submit awaits these. */

export async function notifyProjectSubmitted(input: {
  projectId: string;
  reference: string;
  projectName: string;
}) {
  await Promise.all([
    notifyAdmins({
      kind: "project.submitted",
      title: "New project submitted",
      body: `${input.reference} · ${input.projectName}`,
      projectId: input.projectId,
      href: `/admin/client-projects/${input.projectId}`,
      meta: { reference: input.reference },
      channels: ["in_app"],
    }),
    notifyClient({
      kind: "project.submitted",
      title: "We received your project brief",
      body: `Your reference is ${input.reference}. We’ll review it and follow up here.`,
      projectId: input.projectId,
      href: "/portal/project",
      meta: { reference: input.reference },
    }),
  ]);
}

async function readStudioEmail() {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.from("site_settings").select("studio_email").limit(1).maybeSingle();
    const email = typeof data?.studio_email === "string" ? data.studio_email.trim() : "";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
  } catch {
    return "";
  }
}

/** Send portal access details to the client, and a copy of the brief to the studio inbox. */
export async function sendProjectSubmittedEmail(input: {
  clientName: string;
  clientEmail: string;
  reference: string;
  phone: string;
  accessCode: string;
  projectName: string;
  estimate: string;
  projectId: string;
}) {
  if (!isEmailConfigured()) {
    console.error("[email] Skipping project submitted email - RESEND_API_KEY is not set");
    return "not sent: RESEND_API_KEY is not set on the server";
  }

  const clientEmail = input.clientEmail.trim();
  if (!clientEmail) {
    console.error("[email] Skipping project submitted email - client email is empty");
    return "not sent: the brief has no email address";
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://helacode.lk";
  const portalUrl = `${siteUrl}/portal`;
  const clientMail = projectSubmittedEmail({
    clientName: input.clientName,
    reference: input.reference,
    phone: input.phone,
    accessCode: input.accessCode,
    portalUrl,
  });

  const clientResult = await sendEmail({
    to: clientEmail,
    subject: `Your HelaCode Project: ${input.reference}`,
    html: clientMail.html,
    text: clientMail.text,
  });

  const notes = [
    clientResult.ok ? `sent to ${clientEmail}` : `not sent to ${clientEmail}: ${clientResult.error ?? "failed"}`,
  ];
  if (!clientResult.ok) {
    console.error(`[email] Failed to send to ${clientEmail}:`, clientResult.error);
  }

  const studioEmail = await readStudioEmail();
  if (studioEmail && studioEmail.toLowerCase() !== clientEmail.toLowerCase()) {
    const adminUrl = `${siteUrl}/admin/client-projects/${input.projectId}`;
    const studioMail = projectSubmittedStudioEmail({
      clientName: input.clientName,
      clientEmail,
      phone: input.phone,
      reference: input.reference,
      projectName: input.projectName,
      estimate: input.estimate,
      adminUrl,
    });
    const studioResult = await sendEmail({
      to: studioEmail,
      subject: `New brief ${input.reference} · ${input.projectName}`,
      html: studioMail.html,
      text: studioMail.text,
    });
    notes.push(
      studioResult.ok ? `studio copy sent to ${studioEmail}` : `studio copy failed: ${studioResult.error ?? "failed"}`,
    );
    if (!studioResult.ok) {
      console.error(`[email] Failed to send studio notice to ${studioEmail}:`, studioResult.error);
    }
  }

  return notes.join("; ");
}

export function notifyContactEnquiry(input: { enquiryId: string; name: string; email: string }) {
  void notifyAdmins({
    kind: "enquiry.new",
    title: "New contact enquiry",
    body: `${input.name} · ${input.email}`,
    href: `/admin/enquiries/${input.enquiryId}`,
    meta: { enquiryId: input.enquiryId },
  });
}

export function notifyQuotationCreated(input: {
  projectId: string;
  quotationId: string;
  number: string;
}) {
  void notifyAdmins({
    kind: "quotation.created",
    title: "Quotation created",
    body: `${input.number} saved as draft`,
    projectId: input.projectId,
    href: `/admin/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId },
  });
}

export function notifyQuotationSent(input: {
  projectId: string;
  quotationId: string;
  number: string;
}) {
  void notifyClient({
    kind: "quotation.sent",
    title: "Official quotation ready",
    body: `${input.number} is ready for your review.`,
    projectId: input.projectId,
    href: `/portal/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId },
  });
  void notifyClient({
    kind: "client.action_required",
    title: "Action required: review quotation",
    body: "Please review the quotation, then message HelaCode to confirm it or request changes.",
    projectId: input.projectId,
    href: `/portal/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId, action: "quotation_approval" },
  });
  void notifyAdmins({
    kind: "quotation.sent",
    title: "Quotation sent to client",
    body: input.number,
    projectId: input.projectId,
    href: `/admin/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId },
  });
}

export function notifyQuotationAccepted(input: {
  projectId: string;
  quotationId: string;
  number: string;
}) {
  void notifyAdmins({
    kind: "quotation.accepted",
    title: "Quotation accepted",
    body: `Quotation ${input.number} was accepted`,
    projectId: input.projectId,
    href: `/admin/client-projects/${input.projectId}`,
    meta: { quotationId: input.quotationId },
  });
  void notifyClient({
    kind: "quotation.accepted",
    title: "Quotation accepted",
    body: `Thanks — ${input.number} is confirmed. Advance payment is the next step.`,
    projectId: input.projectId,
    href: "/portal/project/payments",
    meta: { quotationId: input.quotationId },
  });
  void notifyClient({
    kind: "client.action_required",
    title: "Action required: advance payment",
    body: "Complete the advance payment so work can continue.",
    projectId: input.projectId,
    href: "/portal/project/payments",
    meta: { action: "advance_payment" },
  });
}

export function notifyQuotationChangeRequested(input: {
  projectId: string;
  quotationId: string;
  number: string;
}) {
  void notifyAdmins({
    kind: "quotation.change_requested",
    title: "Quotation change requested",
    body: `Client asked for changes on ${input.number}`,
    projectId: input.projectId,
    href: `/admin/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId },
  });
  void notifyClient({
    kind: "quotation.change_requested",
    title: "Change request received",
    body: "HelaCode will review your notes and update the quotation.",
    projectId: input.projectId,
    href: `/portal/quotations/${input.quotationId}`,
    meta: { quotationId: input.quotationId },
  });
}

export function notifyPaymentRecorded(input: {
  projectId: string;
  paymentId: string;
  reference: string;
  amountLabel: string;
  statusLabel: string;
}) {
  void notifyClient({
    kind: "payment.recorded",
    title: "Payment update",
    body: `${input.reference} · ${input.amountLabel} · ${input.statusLabel}`,
    projectId: input.projectId,
    href: "/portal/project/payments",
    meta: { paymentId: input.paymentId },
  });
  void notifyAdmins({
    kind: "payment.recorded",
    title: "Payment recorded",
    body: `${input.reference} · ${input.amountLabel} · ${input.statusLabel}`,
    projectId: input.projectId,
    href: `/admin/payments/${input.paymentId}`,
    meta: { paymentId: input.paymentId },
  });
}

export function notifyNewMessage(input: {
  projectId: string;
  from: "admin" | "client";
  preview: string;
}) {
  if (input.from === "client") {
    void notifyAdmins({
      kind: "message.new",
      title: "New client message",
      body: input.preview,
      projectId: input.projectId,
      href: `/admin/messages/${input.projectId}`,
    });
  } else {
    void notifyClient({
      kind: "message.new",
      title: "New message from HelaCode",
      body: input.preview,
      projectId: input.projectId,
      href: "/portal/project/messages",
    });
  }
}

export function notifyProjectStatusChanged(input: {
  projectId: string;
  statusLabel: string;
  summary: string;
}) {
  void notifyClient({
    kind: "project.status_changed",
    title: "Project status updated",
    body: `${input.statusLabel}. ${input.summary}`.trim(),
    projectId: input.projectId,
    href: "/portal/project/details",
    meta: { statusLabel: input.statusLabel },
  });
  void notifyAdmins({
    kind: "project.status_changed",
    title: "Project status changed",
    body: input.summary,
    projectId: input.projectId,
    href: `/admin/client-projects/${input.projectId}`,
  });
}

export function notifyFileUploaded(input: {
  projectId: string;
  by: "admin" | "client";
  fileName: string;
}) {
  if (input.by === "client") {
    void notifyAdmins({
      kind: "file.uploaded",
      title: "Client uploaded a file",
      body: input.fileName,
      projectId: input.projectId,
      href: "/admin/project-files",
      meta: { fileName: input.fileName },
    });
  } else {
    void notifyClient({
      kind: "file.uploaded",
      title: "New file shared with you",
      body: input.fileName,
      projectId: input.projectId,
      href: "/portal/project/files",
      meta: { fileName: input.fileName },
    });
  }
}
