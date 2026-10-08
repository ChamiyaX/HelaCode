import { cn } from "@/lib/cn";
import type { DashboardChartPoint } from "@/lib/admin/dashboard";
import { formatLkr } from "@/lib/pricing/format";

export function BarChart({
  title,
  points,
  formatValue = (value) => String(value),
  empty = "No data yet.",
}: {
  title: string;
  points: DashboardChartPoint[];
  formatValue?: (value: number) => string;
  empty?: string;
}) {
  const max = Math.max(...points.map((point) => point.value), 0);
  return (
    <section className="rounded-xl border border-white/8 bg-elevated p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {points.length === 0 || max === 0 ? (
        <p className="mt-4 text-sm text-white/45">{empty}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {points.map((point) => {
            const width = max > 0 ? Math.max(4, Math.round((point.value / max) * 100)) : 0;
            return (
              <li key={point.key}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-[12px]">
                  <span className="truncate text-white/65">{point.label}</span>
                  <span className="shrink-0 tabular-nums text-white/85">{formatValue(point.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/8">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-maroon to-gold/80 transition-[width] duration-500"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function RevenueBars({
  title,
  points,
}: {
  title: string;
  points: DashboardChartPoint[];
}) {
  const max = Math.max(...points.map((point) => point.value), 0);
  return (
    <section className="rounded-xl border border-white/8 bg-elevated p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {max === 0 ? (
        <p className="mt-4 text-sm text-white/45">No recorded revenue in the last six months.</p>
      ) : (
        <div className="mt-6 flex h-40 items-end gap-2 sm:gap-3">
          {points.map((point) => {
            const height = max > 0 ? Math.max(6, Math.round((point.value / max) * 100)) : 0;
            return (
              <div key={point.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <p className="text-[10px] tabular-nums text-white/45">{point.value ? formatLkr(point.value) : "—"}</p>
                <div className="flex h-28 w-full items-end justify-center">
                  <div
                    className={cn(
                      "w-full max-w-[2.25rem] rounded-t-md transition-[height] duration-500",
                      point.value > 0 ? "bg-gradient-to-t from-maroon to-gold/70" : "bg-white/8",
                    )}
                    style={{ height: `${height}%` }}
                    title={formatLkr(point.value)}
                  />
                </div>
                <p className="truncate text-[11px] text-white/50">{point.label}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
