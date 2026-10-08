import { cn } from "@/lib/cn";

export function PortalSection({
  id,
  eyebrow,
  title,
  children,
  className,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-24", className)}>
      <div className="border-b border-white/[0.06] pb-4">
        {eyebrow ? (
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold">{eyebrow}</p>
        ) : null}
        <h2 className="mt-2 font-display text-xl tracking-tight text-soft sm:text-2xl">{title}</h2>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function PortalEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-8 text-sm leading-relaxed text-cool">
      {children}
    </div>
  );
}
