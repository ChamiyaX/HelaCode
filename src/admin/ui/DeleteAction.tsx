"use client";

import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";

/** Red text button that asks for confirmation, then calls DELETE on `endpoint`. */
export function DeleteAction({
  endpoint,
  title,
  body,
  label = "Delete",
  confirmLabel = "Delete",
  onDeleted,
  className,
}: {
  endpoint: string;
  title: string;
  body: string;
  label?: string;
  confirmLabel?: string;
  onDeleted: () => void | Promise<void>;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await adminJson(endpoint, { method: "DELETE" });
      setOpen(false);
      await onDeleted();
    } catch (err) {
      setOpen(false);
      setError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className={
          className ??
          "inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-red-300 hover:text-red-200"
        }
      >
        {label}
      </button>
      {error ? (
        <span role="alert" className="basis-full text-[12px] text-red-300">
          {error}
        </span>
      ) : null}
      <ConfirmDialog
        open={open}
        title={title}
        body={body}
        confirmLabel={confirmLabel}
        busy={busy}
        onConfirm={() => void confirm()}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
