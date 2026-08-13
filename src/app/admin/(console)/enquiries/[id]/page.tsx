"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { StatusSelect } from "@/admin/ui/StatusBadge";
import type { Enquiry, EnquiryStatus } from "@/types/cms";

export default function EnquiryPage() {
  const params = useParams<{ id: string }>();
  const { data, error, loading, reload, setData } = useAdminQuery<Enquiry>(
    params.id ? `/api/admin/enquiries/${params.id}` : null,
  );
  const [updating, setUpdating] = useState(false);

  if (loading) return <LoadingState label="Loading enquiry…" />;
  if (error || !data) return <ErrorState message={error || "Enquiry not found."} onRetry={() => void reload()} />;

  async function onStatus(status: EnquiryStatus) {
    if (!params.id) return;
    setUpdating(true);
    try {
      const updated = await adminJson<Enquiry>(`/api/admin/enquiries/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setData(updated);
    } finally {
      setUpdating(false);
    }
  }

  const fields = [
    ["Name", data.name],
    ["Email", data.email],
    ["Phone", data.phone || "—"],
    ["Business", data.business || "—"],
    ["Website type", data.websiteType || "—"],
    ["Selected package", data.package || "—"],
    ["Selected demo", data.demo || "—"],
    ["Project", data.project || "—"],
    ["Budget", data.budget || "—"],
    ["Date", formatDate(data.date)],
  ];

  return (
    <div>
      <PageHeader
        title={data.name}
        description="Enquiry detail"
        action={
          <Link href="/admin/enquiries" className="text-[13px] text-[#93c5fd]">
            Back to list
          </Link>
        }
      />
      <div className="max-w-2xl rounded-xl border border-white/8 bg-elevated p-5">
        <div className="mb-5">
          <p className="mb-2 text-[12px] text-white/45">Status</p>
          <StatusSelect value={data.status} disabled={updating} onChange={(status) => void onStatus(status)} />
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] uppercase tracking-wide text-white/35">{label}</dt>
              <dd className="mt-1 text-sm text-white/85">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <p className="text-[11px] uppercase tracking-wide text-white/35">Message</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/85">{data.message}</p>
        </div>
      </div>
    </div>
  );
}
