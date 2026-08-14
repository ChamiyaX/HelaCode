"use client";

import { useRef, useState } from "react";
import { adminJson, adminUpload } from "@/admin/lib/client";
import { Field, TextInput } from "@/admin/ui/fields";
import { storagePathFromPublicUrl } from "@/lib/supabase/media";

export function ImageField({
  label,
  value,
  onChange,
  folder = "site",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: "profile" | "projects" | "demos" | "site";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [localPreview, setLocalPreview] = useState("");

  async function onFile(file: File) {
    setError("");
    setUploading(true);
    const blob = URL.createObjectURL(file);
    setLocalPreview(blob);
    try {
      const result = await adminUpload(file, folder, value);
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      URL.revokeObjectURL(blob);
      setLocalPreview("");
      setUploading(false);
    }
  }

  async function onDelete() {
    setError("");
    setRemoving(true);
    try {
      if (storagePathFromPublicUrl(value)) {
        await adminJson("/api/admin/upload", { method: "DELETE", body: JSON.stringify({ url: value }) });
      }
      onChange("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Field label={label} hint="Uploads go to Supabase Storage. Local /work paths still work for seeded assets.">
      <div className="flex flex-col gap-2 sm:flex-row">
        <TextInput value={value} onChange={(event) => onChange(event.target.value)} placeholder="/work/cover.jpg" />
        <button
          type="button"
          className="shrink-0 rounded-lg border border-white/12 px-3 py-2 text-[13px] text-white/80 hover:bg-white/5"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading…" : value ? "Replace" : "Upload"}
        </button>
        {value ? (
          <button
            type="button"
            className="shrink-0 rounded-lg border border-white/12 px-3 py-2 text-[13px] text-red-300 hover:bg-white/5"
            onClick={() => void onDelete()}
            disabled={removing}
          >
            {removing ? "Removing…" : "Delete"}
          </button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
            event.target.value = "";
          }}
        />
      </div>
      {localPreview || value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={localPreview || value}
          alt="Preview"
          className="mt-3 max-h-96 w-full max-w-2xl rounded-lg bg-black/40 object-contain ring-1 ring-white/10"
        />
      ) : null}
      {error ? <p className="mt-1 text-[12px] text-red-300">{error}</p> : null}
    </Field>
  );
}
