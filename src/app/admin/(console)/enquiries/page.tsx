"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Drawer } from "@/admin/ui/Drawer";
import { StatusBadge, StatusSelect } from "@/admin/ui/StatusBadge";
import { enquiryStatuses, type Enquiry, type EnquiryStatus } from "@/types/cms";

export default function AdminEnquiriesPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<Enquiry[]>("/api/admin/enquiries");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<EnquiryStatus | "All">("All");
  const [updating, setUpdating] = useState(false);

  const rows = useMemo(() => {
    if (!data) return [];
    if (filter === "All") return data;
    return data.filter((item) => item.status === filter);
  }, [data, filter]);

  const selected = data?.find((item) => item.id === selectedId) ?? null;

  async function updateStatus(id: string, status: EnquiryStatus) {
    setUpdating(true);
    try {
      const updated = await adminJson<Enquiry>(`/api/admin/enquiries/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setData((current) => current?.map((item) => (item.id === id ? updated : item)) ?? null);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <LoadingState label="Loading enquiries…" />;
  if (error || !data) return <ErrorState message={error || "Could not load enquiries."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title="Contact Enquiries" description="Client briefs from the public contact form." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["All", ...enquiryStatuses] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`min-h-11 rounded-full px-4 py-2 text-[12px] ${
              filter === status ? "bg-maroon text-white" : "bg-white/8 text-white/60"
            }`}
          >
            {status}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No enquiries" body="New contact form submissions will appear here with status New." />
      ) : (
        <AdminResponsiveList
          rows={rows}
          rowKey={(enquiry) => enquiry.id}
          onRowClick={(enquiry) => setSelectedId(enquiry.id)}
          mobileTitle={(enquiry) => (
            <button
              type="button"
              onClick={() => setSelectedId(enquiry.id)}
              className="min-h-11 w-full text-left font-medium text-white underline-offset-2 hover:underline"
            >
              {enquiry.name}
            </button>
          )}
          mobileAside={(enquiry) => <StatusBadge status={enquiry.status} />}
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (enquiry) => <span className="font-medium text-white">{enquiry.name}</span>,
            },
            {
              id: "email",
              header: "Email",
              mobileLabel: "Email",
              cell: (enquiry) => <span className="text-white/65">{enquiry.email}</span>,
            },
            {
              id: "business",
              header: "Business",
              mobileLabel: "Business",
              cell: (enquiry) => <span className="text-white/65">{enquiry.business || "—"}</span>,
            },
            {
              id: "package",
              header: "Package",
              mobileLabel: "Package",
              cell: (enquiry) => <span className="text-white/65">{enquiry.package || "—"}</span>,
            },
            {
              id: "date",
              header: "Date",
              mobileLabel: "Date",
              cell: (enquiry) => <span className="text-white/55">{formatDate(enquiry.date)}</span>,
            },
            {
              id: "status",
              header: "Status",
              cell: (enquiry) => <StatusBadge status={enquiry.status} />,
            },
          ]}
        />
      )}

      <Drawer open={Boolean(selected)} title={selected?.name ?? "Enquiry"} onClose={() => setSelectedId(null)}>
        {selected ? (
          <EnquiryDetail
            enquiry={selected}
            updating={updating}
            onStatus={(status) => void updateStatus(selected.id, status)}
          />
        ) : null}
      </Drawer>
    </div>
  );
}

function EnquiryDetail({
  enquiry,
  updating,
  onStatus,
}: {
  enquiry: Enquiry;
  updating: boolean;
  onStatus: (status: EnquiryStatus) => void;
}) {
  const rows = [
    ["Email", enquiry.email],
    ["Phone", enquiry.phone || "—"],
    ["Business", enquiry.business || "—"],
    ["Website type", enquiry.websiteType || "—"],
    ["Package", enquiry.package || "—"],
    ["Demo", enquiry.demo || "—"],
    ["Project", enquiry.project || "—"],
    ["Budget", enquiry.budget || "—"],
    ["Date", formatDate(enquiry.date)],
  ];

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between gap-3">
        <StatusSelect value={enquiry.status} disabled={updating} onChange={onStatus} />
        <Link href={`/admin/enquiries/${enquiry.id}`} className="inline-flex min-h-11 items-center text-[13px] text-[#93c5fd]">
          Open page
        </Link>
      </div>
      <dl className="space-y-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] uppercase tracking-wide text-white/35">{label}</dt>
            <dd className="mt-0.5 text-white/85">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-[11px] uppercase tracking-wide text-white/35">Message</p>
        <p className="mt-1 whitespace-pre-wrap text-white/85">{enquiry.message}</p>
      </div>
    </div>
  );
}
