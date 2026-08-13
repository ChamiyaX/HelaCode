"use client";

import { enquiryStatuses, type EnquiryStatus } from "@/types/cms";

const tones: Record<EnquiryStatus, string> = {
  New: "bg-sky-500/15 text-sky-200",
  Contacted: "bg-amber-500/15 text-amber-200",
  "In Progress": "bg-maroon/20 text-[#f2c15e]",
  Completed: "bg-emerald-500/15 text-emerald-200",
  Archived: "bg-white/10 text-white/55",
};

export function StatusBadge({ status }: { status: EnquiryStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${tones[status]}`}>
      {status}
    </span>
  );
}

export function StatusSelect({
  value,
  onChange,
  disabled,
}: {
  value: EnquiryStatus;
  onChange: (status: EnquiryStatus) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as EnquiryStatus)}
      className="rounded-lg border border-white/10 bg-obsidian px-2 py-1.5 text-[13px] text-white"
    >
      {enquiryStatuses.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}
