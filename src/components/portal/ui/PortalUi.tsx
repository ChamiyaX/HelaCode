import Link from "next/link";
import { cn } from "@/lib/cn";

export function PortalBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "gold" | "success" | "warn" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.14em]",
        tone === "neutral" && "bg-white/8 text-cool",
        tone === "gold" && "bg-gold/15 text-gold",
        tone === "success" && "bg-emerald-500/15 text-emerald-300",
        tone === "warn" && "bg-amber-500/15 text-amber-200",
        tone === "danger" && "bg-red-500/15 text-red-300",
      )}
    >
      {children}
    </span>
  );
}

export function PortalProgress({
  value,
  label,
  size = "md",
}: {
  value: number;
  label?: string;
  size?: "sm" | "md" | "lg";
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {label ? (
        <div className="mb-2 flex items-end justify-between gap-3">
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">{label}</p>
          <p className="font-display tabular-nums text-gold">{pct}%</p>
        </div>
      ) : null}
      <div
        className={cn(
          "overflow-hidden rounded-full bg-white/10",
          size === "sm" && "h-1",
          size === "md" && "h-1.5",
          size === "lg" && "h-2.5",
        )}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label ? `${label} ${pct}%` : `Progress ${pct}%`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-maroon via-crimson to-gold transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function PortalCard({
  children,
  className,
  href,
}: {
  children: React.ReactNode;
  className?: string;
  href?: string;
}) {
  const classes = cn(
    "rounded-2xl border border-white/[0.07] bg-elevated/55 p-5 shadow-[0_1px_0_rgb(255_255_255_/_0.03)]",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={cn(classes, "block transition hover:border-white/14 hover:bg-elevated/70")}>
        {children}
      </Link>
    );
  }
  return <div className={classes}>{children}</div>;
}

export function PortalStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <PortalCard>
      <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">{label}</p>
      <div className="mt-2 font-display text-xl tracking-tight text-soft sm:text-2xl">{value}</div>
      {hint ? <p className="mt-2 text-sm text-cool">{hint}</p> : null}
    </PortalCard>
  );
}

export function PortalCta({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium transition",
        variant === "primary" && "bg-maroon text-soft hover:bg-crimson",
        variant === "ghost" && "border border-white/12 text-soft hover:border-gold/40 hover:text-gold",
      )}
    >
      {children}
    </Link>
  );
}
