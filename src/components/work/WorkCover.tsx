import { cn } from "@/lib/cn";

export function WorkPlaceholder({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center overflow-hidden bg-graphite",
        className,
      )}
      aria-hidden
    >
      <span className="absolute inset-5 border border-maroon/30 sm:inset-8" />
      <span className="absolute left-[12%] right-[12%] top-1/2 h-px bg-gold/40" />
    </div>
  );
}
