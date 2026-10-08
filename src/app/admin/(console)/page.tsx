"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { BarChart, RevenueBars } from "@/admin/ui/charts";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import type { OpsDashboardPayload } from "@/lib/admin/dashboard";
import { formatLkr } from "@/lib/pricing/format";
import { cn } from "@/lib/cn";

const urgencyClass = {
  high: "border-amber-500/25 bg-amber-500/8 text-amber-100",
  medium: "border-white/10 bg-white/[0.03] text-white/80",
  low: "border-white/8 bg-transparent text-white/65",
} as const;

export default function AdminDashboardPage() {
  const { data, error, loading, reload } = useAdminQuery<OpsDashboardPayload>("/api/admin/dashboard");

  if (loading) return <LoadingState label="Loading dashboard…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load dashboard."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Delivery overview across enquiries, projects, quotations, and payments."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.metrics.map((card) => (
          <Link
            key={card.key}
            href={card.href}
            className="rounded-xl border border-white/8 bg-elevated p-4 transition hover:border-white/16"
          >
            <p className="text-[12px] text-white/45">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{card.display}</p>
            {card.hint ? <p className="mt-1 text-[11px] text-white/35">{card.hint}</p> : null}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <BarChart title="Project pipeline" points={data.charts.pipeline} empty="No active pipeline yet." />
        <RevenueBars title="Revenue (last 6 months)" points={data.charts.revenueByMonth} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-white/8 bg-elevated p-5 xl:col-span-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">Pending Actions</h2>
            <span className="text-[11px] text-white/35">{data.pendingActions.length}</span>
          </div>
          {data.pendingActions.length === 0 ? (
            <p className="mt-4 text-sm text-white/45">You’re clear — nothing needs attention.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.pendingActions.map((action) => (
                <li key={action.id}>
                  <Link
                    href={action.href}
                    className={cn(
                      "block rounded-lg border px-3 py-2.5 transition hover:border-white/20",
                      urgencyClass[action.urgency],
                    )}
                  >
                    <p className="text-sm font-medium text-white">{action.label}</p>
                    <p className="mt-0.5 text-[12px] text-white/45">{action.detail}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-white/8 bg-elevated p-5 xl:col-span-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">Recent Projects</h2>
            <Link href="/admin/client-projects" className="text-[13px] text-gold hover:underline">
              View all
            </Link>
          </div>
          {data.recentProjects.length === 0 ? (
            <p className="mt-4 text-sm text-white/45">No client projects yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/6">
              {data.recentProjects.map((project) => (
                <li key={project.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/client-projects/${project.id}`}
                        className="font-mono text-sm text-white hover:underline"
                      >
                        {project.reference}
                      </Link>
                      <p className="mt-0.5 truncate text-[12px] text-white/45">
                        {project.clientName} · {project.projectName}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] font-medium text-white/70">{project.statusLabel}</p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-white/40">{project.progress}%</p>
                    </div>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/8">
                    <div className="h-full rounded-full bg-maroon" style={{ width: `${project.progress}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-white/8 bg-elevated p-5 xl:col-span-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">Recent Enquiries</h2>
            <Link href="/admin/leads" className="text-[13px] text-gold hover:underline">
              Leads
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <p className="mt-4 text-sm text-white/45">No new enquiries.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/6">
              {data.recentEnquiries.map((enquiry) => (
                <li key={enquiry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={enquiry.href} className="text-sm text-white hover:underline">
                      {enquiry.name}
                    </Link>
                    <p className="mt-0.5 truncate text-[12px] text-white/40">{enquiry.detail}</p>
                    <p className="mt-1 text-[11px] text-white/30">{formatDate(enquiry.createdAt)}</p>
                  </div>
                  <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/55">
                    {enquiry.kind === "project" ? "Brief" : "Contact"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="mt-6 text-[11px] text-white/30">
        Updated {formatDate(data.generatedAt)}
        {data.metrics.find((item) => item.key === "totalRevenue")
          ? ` · Revenue ${formatLkr(data.metrics.find((item) => item.key === "totalRevenue")!.value)}`
          : null}
      </p>
    </div>
  );
}
