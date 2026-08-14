"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export type ThemedSelectOption = {
  value: string;
  label: string;
};

type ThemedSelectProps = {
  name: string;
  value: string;
  options: ThemedSelectOption[];
  onChange?: (value: string) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
};

type MenuBox = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function ThemedSelect({
  name,
  value,
  options,
  onChange,
  disabled = false,
  id,
  className,
}: ThemedSelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<MenuBox | null>(null);
  const selected = options.find((item) => item.value === value) ?? options[0];

  const updateBox = () => {
    const trigger = buttonRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(288, Math.max(160, openUp ? spaceAbove : spaceBelow));
    setBox({
      top: openUp ? rect.top - maxHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateBox();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onReposition = () => updateBox();

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  const menu =
    open && box
      ? createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            aria-labelledby={selectId}
            style={{
              top: box.top,
              left: box.left,
              width: box.width,
              maxHeight: box.maxHeight,
            }}
            className="fixed z-[80] overflow-auto border border-white/12 bg-[#1D181C] py-1 shadow-[0_22px_48px_-18px_rgb(13_11_14_/_0.95)]"
          >
            {options.map((item) => {
              const active = item.value === value;
              return (
                <li key={item.value || "empty"} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={cn(
                      "flex min-h-11 w-full px-4 py-2.5 text-left text-sm text-[#F7F3EE] transition-colors",
                      active ? "bg-[#8B1E3F]/40 text-[#F7F3EE]" : "hover:bg-white/[0.06] hover:text-[#F2C15E]",
                    )}
                    onClick={() => {
                      onChange?.(item.value);
                      setOpen(false);
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={cn("relative mt-2", className)}>
      <input type="hidden" name={name} value={value} />
      <button
        ref={buttonRef}
        id={selectId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex min-h-12 w-full items-center justify-between gap-3 border-0 border-b border-white/10 bg-transparent py-3 text-left text-base text-soft outline-none transition-colors",
          "focus-visible:border-gold disabled:opacity-60",
          open && "border-gold",
        )}
      >
        <span>{selected?.label ?? ""}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-gold/80 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {menu}
    </div>
  );
}
