import type {
  DashboardAction,
  DashboardChartPoint,
  DashboardEnquiryRow,
  DashboardMetric,
  DashboardProjectRow,
  OpsDashboardPayload,
} from "@/lib/admin/dashboard";
import { formatLkr } from "@/lib/pricing/format";
import {
  isManagedProjectStatus,
  managedProjectStatusLabels,
  type ManagedProjectStatus,
} from "@/lib/projects/statuses";
import { listEnquiries } from "@/server/cms/repo";
import { listAdminConversations } from "@/server/messages/store";
import { listAdminPayments } from "@/server/payments/store";
import { listAdminClientProjects } from "@/server/projects/store";
import { listAdminQuotations, listUnreadChangeRequests } from "@/server/quotations/store";

const ACTIVE_STATUSES: ManagedProjectStatus[] = [
  "ui_design",
  "in_progress",
  "client_review",
  "revisions",
  "final_approval",
  "ready_for_launch",
  "live",
];
const PENDING_QUOTE_STATUSES: ManagedProjectStatus[] = ["new_enquiry", "quotation_sent"];
const PENDING_PAYMENT_STATUSES: ManagedProjectStatus[] = [
  "advance_payment_pending",
  "final_payment_pending",
];

function monthKey(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year!, (month ?? 1) - 1, 1);
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit" }).format(date);
}

function lastSixMonthKeys() {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

function countByStatus(projects: Awaited<ReturnType<typeof listAdminClientProjects>>, statuses: ManagedProjectStatus[]) {
  return projects.filter((project) => statuses.includes(project.status as ManagedProjectStatus)).length;
}

function buildPipelineChart(projects: Awaited<ReturnType<typeof listAdminClientProjects>>): DashboardChartPoint[] {
  const order: ManagedProjectStatus[] = [
    "new_enquiry",
    "quotation_sent",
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
  ];
  const counts = new Map<string, number>();
  for (const project of projects) {
    if (!isManagedProjectStatus(project.status)) continue;
    if (!order.includes(project.status)) continue;
    counts.set(project.status, (counts.get(project.status) ?? 0) + 1);
  }
  return order
    .map((status) => ({
      key: status,
      label: managedProjectStatusLabels[status]
        .split(" ")
        .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
        .join(" "),
      value: counts.get(status) ?? 0,
    }))
    .filter((point) => point.value > 0);
}

function buildRevenueChart(payments: Awaited<ReturnType<typeof listAdminPayments>>): DashboardChartPoint[] {
  const keys = lastSixMonthKeys();
  const totals = new Map(keys.map((key) => [key, 0]));
  for (const payment of payments) {
    if (payment.status !== "paid" && payment.status !== "partial") continue;
    const when = payment.paidAt || payment.paymentDate || payment.createdAt;
    const key = monthKey(when);
    if (!key || !totals.has(key)) continue;
    totals.set(key, (totals.get(key) ?? 0) + payment.amount);
  }
  return keys.map((key) => ({
    key,
    label: monthLabel(key),
    value: totals.get(key) ?? 0,
  }));
}

export async function getOpsDashboard(): Promise<OpsDashboardPayload> {
  const [projects, enquiries, payments, quotations, changeRequests, conversations] = await Promise.all([
    listAdminClientProjects(),
    listEnquiries(),
    listAdminPayments(),
    listAdminQuotations(),
    listUnreadChangeRequests(),
    listAdminConversations(),
  ]);

  const newContactEnquiries = enquiries.filter((item) => item.status === "New");
  const newProjectEnquiries = projects.filter((project) => project.status === "new_enquiry");
  const newEnquiriesCount = newContactEnquiries.length + newProjectEnquiries.length;

  const pendingQuoteProjects = countByStatus(projects, PENDING_QUOTE_STATUSES);
  const openQuotations = quotations.filter((quote) =>
    ["draft", "sent", "viewed", "change_requested"].includes(quote.status),
  ).length;

  const pendingPaymentProjects = countByStatus(projects, PENDING_PAYMENT_STATUSES);
  const pendingPaymentRows = payments.filter(
    (payment) => payment.status === "pending" || payment.status === "partial",
  ).length;

  const totalRevenue = payments
    .filter((payment) => payment.status === "paid" || payment.status === "partial")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const unreadMessages = conversations.reduce((sum, item) => sum + item.unreadCount, 0);

  const metrics: DashboardMetric[] = [
    {
      key: "newEnquiries",
      label: "New Enquiries",
      value: newEnquiriesCount,
      display: String(newEnquiriesCount),
      href: "/admin/leads",
      hint: `${newProjectEnquiries.length} briefs · ${newContactEnquiries.length} contact`,
    },
    {
      key: "activeProjects",
      label: "Active Projects",
      value: countByStatus(projects, ACTIVE_STATUSES),
      display: String(countByStatus(projects, ACTIVE_STATUSES)),
      href: "/admin/client-projects",
    },
    {
      key: "pendingQuotations",
      label: "Pending Quotations",
      value: Math.max(pendingQuoteProjects, openQuotations),
      display: String(Math.max(pendingQuoteProjects, openQuotations)),
      href: "/admin/quotations",
      hint: `${pendingQuoteProjects} projects · ${openQuotations} open quotes`,
    },
    {
      key: "pendingPayments",
      label: "Pending Payments",
      value: Math.max(pendingPaymentProjects, pendingPaymentRows),
      display: String(Math.max(pendingPaymentProjects, pendingPaymentRows)),
      href: "/admin/payments",
    },
    {
      key: "clientReview",
      label: "Client Review",
      value: countByStatus(projects, ["client_review"]),
      display: String(countByStatus(projects, ["client_review"])),
      href: "/admin/client-projects",
    },
    {
      key: "completedProjects",
      label: "Completed Projects",
      value: countByStatus(projects, ["completed"]),
      display: String(countByStatus(projects, ["completed"])),
      href: "/admin/client-projects",
    },
    {
      key: "totalRevenue",
      label: "Total Revenue",
      value: totalRevenue,
      display: formatLkr(totalRevenue),
      href: "/admin/payments",
      hint: "Paid + partial payments",
    },
  ];

  const recentProjects: DashboardProjectRow[] = projects.slice(0, 8).map((project) => ({
    id: project.id,
    reference: project.reference,
    projectName: project.projectName,
    clientName: project.clientName,
    status: project.status,
    statusLabel: project.statusLabel,
    progress: project.progress,
    estimatedPrice: project.estimatedPrice,
    createdAt: project.createdAt,
  }));

  const recentEnquiries: DashboardEnquiryRow[] = [
    ...newProjectEnquiries.slice(0, 6).map((project) => ({
      id: `project-${project.id}`,
      kind: "project" as const,
      name: project.clientName,
      detail: `${project.reference} · ${project.projectName}`,
      status: project.statusLabel,
      href: `/admin/client-projects/${project.id}`,
      createdAt: project.createdAt,
    })),
    ...newContactEnquiries.slice(0, 6).map((enquiry) => ({
      id: `contact-${enquiry.id}`,
      kind: "contact" as const,
      name: enquiry.name,
      detail: enquiry.email || enquiry.phone || enquiry.business || "Contact form",
      status: enquiry.status,
      href: `/admin/enquiries/${enquiry.id}`,
      createdAt: enquiry.date,
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);

  const pendingActions: DashboardAction[] = [];

  if (newProjectEnquiries.length) {
    pendingActions.push({
      id: "review-briefs",
      label: "Review new project briefs",
      detail: `${newProjectEnquiries.length} waiting in New Enquiry`,
      href: "/admin/leads",
      urgency: "high",
    });
  }
  if (newContactEnquiries.length) {
    pendingActions.push({
      id: "contact-leads",
      label: "Follow up contact enquiries",
      detail: `${newContactEnquiries.length} marked New`,
      href: "/admin/leads",
      urgency: "high",
    });
  }
  if (changeRequests.length) {
    pendingActions.push({
      id: "quote-changes",
      label: "Quotation change requests",
      detail: `${changeRequests.length} open`,
      href: "/admin/quotations",
      urgency: "high",
    });
  }
  if (unreadMessages) {
    pendingActions.push({
      id: "unread-messages",
      label: "Unread client messages",
      detail: `${unreadMessages} unread`,
      href: "/admin/messages",
      urgency: "medium",
    });
  }
  if (pendingPaymentRows) {
    pendingActions.push({
      id: "record-payments",
      label: "Pending payment records",
      detail: `${pendingPaymentRows} to confirm`,
      href: "/admin/payments",
      urgency: "medium",
    });
  }
  if (pendingQuoteProjects) {
    pendingActions.push({
      id: "send-quotes",
      label: "Projects awaiting quotation",
      detail: `${pendingQuoteProjects} in review / quote sent`,
      href: "/admin/quotations",
      urgency: "medium",
    });
  }
  if (countByStatus(projects, ["client_review"])) {
    pendingActions.push({
      id: "client-review",
      label: "Projects in client review",
      detail: `${countByStatus(projects, ["client_review"])} waiting on feedback`,
      href: "/admin/client-projects",
      urgency: "low",
    });
  }

  return {
    metrics,
    recentProjects,
    recentEnquiries,
    pendingActions: pendingActions.slice(0, 8),
    charts: {
      pipeline: buildPipelineChart(projects),
      revenueByMonth: buildRevenueChart(payments),
    },
    generatedAt: new Date().toISOString(),
  };
}
