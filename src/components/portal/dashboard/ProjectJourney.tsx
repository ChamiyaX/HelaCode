import type { JourneyStep } from "@/lib/portal/journey";
import { PortalBadge } from "@/components/portal/ui/PortalUi";
import { cn } from "@/lib/cn";

export function ProjectJourney({ steps, currentDetail }: { steps: JourneyStep[]; currentDetail?: string }) {
  return (
    <ol className="relative space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
            {!isLast ? (
              <span
                className={cn(
                  "absolute left-[0.94rem] top-8 h-[calc(100%-1.15rem)] w-px",
                  step.phase === "completed" ? "bg-gold/45" : "bg-white/10",
                )}
                aria-hidden
              />
            ) : null}

            <span
              className={cn(
                "relative z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[0.65rem] font-medium",
                step.phase === "completed" && "border-gold bg-gold text-obsidian",
                step.phase === "current" &&
                  "border-gold bg-maroon/45 text-gold shadow-[0_0_0_4px_rgb(217_164_65_/_0.12)]",
                step.phase === "upcoming" && "border-white/15 bg-elevated text-muted",
              )}
              aria-hidden
            >
              {step.phase === "completed" ? "✓" : index + 1}
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className={cn("text-base font-medium", step.phase === "upcoming" ? "text-cool" : "text-soft")}>
                  {step.title}
                </p>
                <PortalBadge
                  tone={step.phase === "completed" ? "success" : step.phase === "current" ? "gold" : "neutral"}
                >
                  {step.phase === "completed" ? "Done" : step.phase === "current" ? "Current" : "Up next"}
                </PortalBadge>
              </div>
              {step.phase === "current" ? (
                <p className="mt-1.5 text-sm text-cool">{currentDetail || "This is where your project is right now."}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
