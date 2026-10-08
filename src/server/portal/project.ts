import {
  clientProjectStatusLabels,
  portalProjectColumns,
  type ClientProjectStatus,
} from "@/platform/schema";
import { formatLkr } from "@/lib/pricing/format";
import { createServiceClient } from "@/lib/supabase/service";

export type PortalProjectView = {
  reference: string;
  projectName: string;
  projectType: string;
  requirements: string;
  /** Client-facing label */
  status: string;
  /** Raw status key for journey mapping */
  statusKey: string;
  progress: number;
  currentMilestone: string;
  estimatedPrice: string;
  /** Raw estimate for payment rollups; null = custom / unknown. */
  estimatedPriceAmount: number | null;
  currency: "LKR";
  createdAt: string;
};

const select = portalProjectColumns.join(", ");

type ProjectRow = {
  id: string;
  reference: string;
  project_name: string;
  project_type: string | null;
  requirements: string;
  status: string;
  progress: number;
  current_milestone?: string | null;
  estimated_price: number | string | null;
  currency: string;
  created_at: string;
  phone_digits: string;
  submitted_at: string | null;
};

function isStatus(value: string): value is ClientProjectStatus {
  return value in clientProjectStatusLabels;
}

export function toPortalProjectView(row: ProjectRow): PortalProjectView {
  const amount =
    row.estimated_price === null || row.estimated_price === undefined || row.estimated_price === ""
      ? null
      : Number(row.estimated_price);
  const statusLabel = isStatus(row.status) ? clientProjectStatusLabels[row.status] : "In progress";

  return {
    reference: row.reference,
    projectName: row.project_name,
    projectType: row.project_type ?? "",
    requirements: row.requirements ?? "",
    status: statusLabel,
    statusKey: row.status,
    progress: row.progress ?? 0,
    currentMilestone: (row.current_milestone ?? "").trim(),
    estimatedPrice:
      amount === null || !Number.isFinite(amount) ? "Custom quote" : formatLkr(amount),
    estimatedPriceAmount: amount === null || !Number.isFinite(amount) ? null : amount,
    currency: "LKR",
    createdAt: row.created_at,
  };
}

/**
 * Loads one project for portal use. Never returns a list.
 * Selects only portal-safe columns plus phone_digits for session binding.
 */
export async function fetchPortalProjectRow(projectId: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select(`${select}, phone_digits, submitted_at`)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    console.error("[portal]", error.message);
    return null;
  }
  return (data as ProjectRow | null) ?? null;
}
