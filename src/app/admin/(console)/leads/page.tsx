"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { StatusBadge } from "@/admin/ui/StatusBadge";
import type { AdminProjectListItem } from "@/lib/projects/types";
import type { Enquiry } from "@/types/cms";

type LeadsBundle = {
  projects: AdminProjectListItem[];
  enquiries: Enquiry[];
};

function useLeads() {
  const projects = useAdminQuery<AdminProjectListItem[]>("/api/admin/client-projects");
  const enquiries = useAdminQuery<Enquiry[]>("/api/admin/enquiries");
  const loading = projects.loading || enquiries.loading;
  const error = projects.error || enquiries.error;
  const data: LeadsBundle | null =
    projects.data && enquiries.data
      ? { projects: projects.data, enquiries: enquiries.data }
      : null;
  return {
    data,
    error,
    loading,
    reload: () => {
      void projects.reload();
      void enquiries.reload();
    },
  };
}

export default function AdminLeadsPage() {
  const { data, error, loading, reload } = useLeads();

  if (loading) return <LoadingState label="Loading leads…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load leads."} onRetry={reload} />;
  }

  const projectLeads = data.projects.filter((project) =>
    ["new_enquiry", "quotation_sent"].includes(project.status),
  );
  const contactLeads = data.enquiries.filter((item) => item.status === "New" || item.status === "Contacted");

  return (
    <div>
      <PageHeader
        title="Leads"
        description="New project briefs from Start a Project and contact-form enquiries."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-white/8 bg-elevated p-4">
          <p className="text-[12px] text-white/45">Project briefs</p>
          <p className="mt-1 text-2xl font-semibold text-white">{projectLeads.length}</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-elevated p-4">
          <p className="text-[12px] text-white/45">Contact enquiries</p>
          <p className="mt-1 text-2xl font-semibold text-white">{contactLeads.length}</p>
        </div>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Project briefs</h2>
          <Link href="/admin/client-projects" className="text-[13px] text-gold hover:underline">
            All projects
          </Link>
        </div>
        {projectLeads.length === 0 ? (
          <EmptyState title="No open project leads" body="Submitted briefs in New Enquiry or Requirements Review appear here." />
        ) : (
          <AdminResponsiveList
            rows={projectLeads}
            rowKey={(project) => project.id}
            mobileTitle={(project) => (
              <>
                <span className="block font-mono">{project.reference}</span>
                <span className="mt-0.5 block text-[12px] font-normal text-white/40">{project.projectName}</span>
              </>
            )}
            mobileHref={(project) => `/admin/client-projects/${project.id}`}
            mobileAside={(project) => (
              <span className="text-[11px] font-medium text-gold">{project.statusLabel}</span>
            )}
            columns={[
              {
                id: "reference",
                header: "Reference",
                cell: (project) => (
                  <>
                    <Link
                      href={`/admin/client-projects/${project.id}`}
                      className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                    >
                      {project.reference}
                    </Link>
                    <p className="text-[12px] text-white/40">{project.projectName}</p>
                  </>
                ),
              },
              {
                id: "client",
                header: "Client",
                mobileLabel: "Client",
                cell: (project) => <span className="text-white/70">{project.clientName}</span>,
              },
              {
                id: "type",
                header: "Type",
                mobileLabel: "Type",
                cell: (project) => <span className="text-white/65">{project.projectType || "—"}</span>,
              },
              {
                id: "stage",
                header: "Stage",
                cell: (project) => <span className="text-[12px] text-white/80">{project.statusLabel}</span>,
              },
              {
                id: "created",
                header: "Created",
                mobileLabel: "Created",
                cell: (project) => <span className="text-white/45">{formatDate(project.createdAt)}</span>,
              },
            ]}
          />
        )}
      </section>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Contact enquiries</h2>
          <Link href="/admin/enquiries" className="text-[13px] text-gold hover:underline">
            Full list
          </Link>
        </div>
        {contactLeads.length === 0 ? (
          <EmptyState title="No open contact leads" body="New and Contacted form submissions appear here." />
        ) : (
          <AdminResponsiveList
            rows={contactLeads}
            rowKey={(enquiry) => enquiry.id}
            mobileTitle={(enquiry) => (
              <>
                <span className="block">{enquiry.name}</span>
                {enquiry.business ? (
                  <span className="mt-0.5 block text-[12px] font-normal text-white/40">{enquiry.business}</span>
                ) : null}
              </>
            )}
            mobileHref={(enquiry) => `/admin/enquiries/${enquiry.id}`}
            mobileAside={(enquiry) => <StatusBadge status={enquiry.status} />}
            columns={[
              {
                id: "name",
                header: "Name",
                cell: (enquiry) => (
                  <>
                    <Link
                      href={`/admin/enquiries/${enquiry.id}`}
                      className="inline-flex min-h-11 items-center text-white hover:underline"
                    >
                      {enquiry.name}
                    </Link>
                    {enquiry.business ? (
                      <p className="text-[12px] text-white/40">{enquiry.business}</p>
                    ) : null}
                  </>
                ),
              },
              {
                id: "contact",
                header: "Contact",
                mobileLabel: "Contact",
                cell: (enquiry) => (
                  <div className="text-white/65">
                    <p>{enquiry.email}</p>
                    <p className="text-[12px] text-white/40">{enquiry.phone}</p>
                  </div>
                ),
              },
              {
                id: "interest",
                header: "Interest",
                mobileLabel: "Interest",
                cell: (enquiry) => (
                  <span className="text-white/65">
                    {[enquiry.websiteType, enquiry.package].filter(Boolean).join(" · ") || "—"}
                  </span>
                ),
              },
              {
                id: "status",
                header: "Status",
                cell: (enquiry) => <StatusBadge status={enquiry.status} />,
              },
              {
                id: "date",
                header: "Date",
                mobileLabel: "Date",
                cell: (enquiry) => <span className="text-white/45">{formatDate(enquiry.date)}</span>,
              },
            ]}
          />
        )}
      </section>
    </div>
  );
}
