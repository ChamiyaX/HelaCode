"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { StatusBadge } from "@/admin/ui/StatusBadge";
import type { DashboardPayload } from "@/types/cms";

export default function AdminDashboardPage() {
  const { data, error, loading, reload } = useAdminQuery<DashboardPayload>("/api/admin/dashboard");

  if (loading) return <LoadingState label="Loading dashboard…" />;
  if (error || !data) return <ErrorState message={error || "Could not load dashboard."} onRetry={() => void reload()} />;

  const cards = [
    { label: "Total works", value: data.totals.projects, href: "/admin/projects" },
    { label: "Total demos", value: data.totals.demos, href: "/admin/demos" },
    { label: "Total packages", value: data.totals.packages, href: "/admin/packages" },
    { label: "Contact enquiries", value: data.totals.enquiries, href: "/admin/enquiries" },
    { label: "Featured works", value: data.totals.featuredProjects, href: "/admin/projects" },
    { label: "New enquiries", value: data.totals.newEnquiries, href: "/admin/enquiries" },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Studio overview. Content here is the CMS working copy, not the public marketing site." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-white/8 bg-elevated p-4 transition hover:border-white/16"
          >
            <p className="text-[12px] text-white/45">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-white/8 bg-elevated p-5">
          <h2 className="text-sm font-semibold text-white">Featured works</h2>
          {data.featuredProjects.length === 0 ? (
            <p className="mt-3 text-sm text-white/45">No featured projects yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/6">
              {data.featuredProjects.map((project) => (
                <li key={project.slug} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <Link href={`/admin/projects/${project.slug}`} className="text-white hover:underline">
                      {project.title}
                    </Link>
                    <p className="text-[12px] text-white/40">{project.category}</p>
                  </div>
                  <span className="text-[12px] text-white/35">{project.year ?? ""}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-white/8 bg-elevated p-5">
          <h2 className="text-sm font-semibold text-white">Recent activity</h2>
          {data.recentActivity.length === 0 ? (
            <p className="mt-3 text-sm text-white/45">No activity yet. Edits and new enquiries will appear here.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.recentActivity.map((item) => (
                <li key={item.id}>
                  <p className="text-sm text-white">{item.summary}</p>
                  <p className="text-[12px] text-white/35">
                    {item.entity} · {formatDate(item.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-white/8 bg-elevated p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Latest enquiries</h2>
          <Link href="/admin/enquiries" className="text-[13px] text-[#93c5fd]">
            View all
          </Link>
        </div>
        {data.recentEnquiries.length === 0 ? (
          <p className="mt-3 text-sm text-white/45">No enquiries yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/6">
            {data.recentEnquiries.map((enquiry) => (
              <li key={enquiry.id} className="flex items-center justify-between py-2.5">
                <div>
                  <Link href={`/admin/enquiries/${enquiry.id}`} className="text-sm text-white hover:underline">
                    {enquiry.name}
                  </Link>
                  <p className="text-[12px] text-white/40">{enquiry.email}</p>
                </div>
                <StatusBadge status={enquiry.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
