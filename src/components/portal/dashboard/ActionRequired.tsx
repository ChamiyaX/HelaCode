import Link from "next/link";
import type { PortalAction } from "@/lib/portal/actions";
import { PortalBadge, PortalCard } from "@/components/portal/ui/PortalUi";
import { cn } from "@/lib/cn";

const urgencyTone = {
  high: "warn" as const,
  medium: "gold" as const,
  low: "neutral" as const,
};

export function ActionRequired({ actions }: { actions: PortalAction[] }) {
  return (
    <section aria-labelledby="action-required-heading">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold">Next steps</p>
          <h2 id="action-required-heading" className="mt-2 font-display text-xl text-soft sm:text-2xl">
            Action Required
          </h2>
        </div>
        <PortalBadge tone={actions.length ? "warn" : "success"}>
          {actions.length ? `${actions.length} open` : "All clear"}
        </PortalBadge>
      </div>

      {actions.length === 0 ? (
        <PortalCard className="border-emerald-500/15 bg-emerald-500/[0.04]">
          <p className="text-sm leading-relaxed text-cool">
            You’re all caught up. We’ll notify you here when something needs your attention.
          </p>
        </PortalCard>
      ) : (
        <ul className="space-y-3">
          {actions.map((action) => (
            <li key={action.id}>
              <PortalCard
                className={cn(
                  action.urgency === "high" && "border-amber-500/25 bg-amber-500/[0.06]",
                  action.urgency === "medium" && "border-gold/20 bg-gold/[0.04]",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-medium text-soft">{action.title}</p>
                      <PortalBadge tone={urgencyTone[action.urgency]}>
                        {action.urgency === "high" ? "Needed now" : action.urgency === "medium" ? "Soon" : "Optional"}
                      </PortalBadge>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-cool">{action.detail}</p>
                  </div>
                  <Link
                    href={action.href}
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-full bg-maroon px-4 text-sm text-soft transition hover:bg-crimson sm:w-auto"
                  >
                    {action.cta}
                  </Link>
                </div>
              </PortalCard>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
