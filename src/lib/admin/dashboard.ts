/** Ops dashboard payload for /admin (not CMS marketing metrics). */

export type DashboardMetricKey =
  | "newEnquiries"
  | "activeProjects"
  | "pendingQuotations"
  | "pendingPayments"
  | "clientReview"
  | "completedProjects"
  | "totalRevenue";

export type DashboardMetric = {
  key: DashboardMetricKey;
  label: string;
  value: number;
  display: string;
  href: string;
  hint?: string;
};

export type DashboardProjectRow = {
  id: string;
  reference: string;
  projectName: string;
  clientName: string;
  status: string;
  statusLabel: string;
  progress: number;
  estimatedPrice: number | null;
  createdAt: string;
};

export type DashboardEnquiryRow = {
  id: string;
  kind: "contact" | "project";
  name: string;
  detail: string;
  status: string;
  href: string;
  createdAt: string;
};

export type DashboardAction = {
  id: string;
  label: string;
  detail: string;
  href: string;
  urgency: "high" | "medium" | "low";
};

export type DashboardChartPoint = {
  key: string;
  label: string;
  value: number;
};

export type OpsDashboardPayload = {
  metrics: DashboardMetric[];
  recentProjects: DashboardProjectRow[];
  recentEnquiries: DashboardEnquiryRow[];
  pendingActions: DashboardAction[];
  charts: {
    pipeline: DashboardChartPoint[];
    revenueByMonth: DashboardChartPoint[];
  };
  generatedAt: string;
};
