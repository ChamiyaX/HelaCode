"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
};

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className={cn(
        "fixed inset-0 m-auto w-[min(92vw,40rem)] rounded-lg border-0 bg-obsidian p-6 text-soft shadow-lift backdrop:bg-graphite/50",
        className,
      )}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={titleId} className="font-display text-2xl tracking-[-0.02em]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 text-cool hover:bg-white/5/5 hover:text-soft"
          aria-label="Close dialog"
        >
          <X className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
