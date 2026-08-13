"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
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
      <PageHeader title="Enquiries" description="Client briefs from the public contact form." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["All", ...enquiryStatuses] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`rounded-full px-3 py-1 text-[12px] ${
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
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Package</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 bg-graphite">
              {rows.map((enquiry) => (
                <tr
                  key={enquiry.id}
                  className="cursor-pointer hover:bg-white/4"
                  onClick={() => setSelectedId(enquiry.id)}
                >
                  <td className="px-4 py-3 font-medium text-white">{enquiry.name}</td>
                  <td className="px-4 py-3 text-white/65">{enquiry.email}</td>
                  <td className="px-4 py-3 text-white/65">{enquiry.business || "—"}</td>
                  <td className="px-4 py-3 text-white/65">{enquiry.package || "—"}</td>
                  <td className="px-4 py-3 text-white/55">{formatDate(enquiry.date)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={enquiry.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
        <Link href={`/admin/enquiries/${enquiry.id}`} className="text-[13px] text-[#93c5fd]">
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
