import Link from "next/link";
import { PortalBadge, PortalProgress } from "@/components/portal/ui/PortalUi";

export function DashboardHero({
  projectName,
  reference,
  status,
  progress,
  happening,
  needToDo,
  actionHref,
}: {
  projectName: string;
  reference: string;
  status: string;
  progress: number;
  happening: string;
  needToDo: string;
  actionHref?: string;
}) {
  return (
    <header className="relative overflow-hidden rounded-[1.25rem] border border-gold/20 bg-gradient-to-br from-maroon/25 via-graphite to-obsidian px-4 py-6 sm:rounded-[1.75rem] sm:px-8 sm:py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 12% 20%, rgb(217 164 65 / 0.18), transparent 45%), radial-gradient(ellipse at 90% 80%, rgb(139 30 63 / 0.35), transparent 40%)",
        }}
      />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-gold">Dashboard</p>
          <PortalBadge tone="gold">{status}</PortalBadge>
        </div>
        <h1 className="mt-4 max-w-2xl break-words font-display text-2xl tracking-tight text-soft sm:text-3xl md:text-4xl">
          {projectName}
        </h1>
        <p className="mt-3 font-mono text-sm tracking-[0.12em] text-cool">{reference}</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-obsidian/35 p-4 lg:col-span-1">
            <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">What’s happening</p>
            <p className="mt-2 text-sm leading-relaxed text-soft">{happening}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-obsidian/35 p-4 lg:col-span-1">
            <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">What you need to do</p>
            {actionHref ? (
              <Link href={actionHref} className="mt-2 inline-flex text-sm leading-relaxed text-gold underline-offset-4 hover:underline">
                {needToDo}
              </Link>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-soft">{needToDo}</p>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 bg-obsidian/35 p-4 lg:col-span-1">
            <PortalProgress value={progress} label="Current progress" size="lg" />
          </div>
        </div>
      </div>
    </header>
  );
}
