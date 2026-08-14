import { cn } from "@/lib/cn";

type HeadingLevel = "h1" | "h2" | "h3" | "h4";

type HeadingProps = {
  as?: HeadingLevel;
  size?: "display" | "xl" | "lg" | "md" | "sm";
  className?: string;
  children: React.ReactNode;
};

const headingSizes = {
  display:
    "font-display text-[clamp(1.85rem,6.4vw,4.5rem)] leading-[1.55] tracking-[-0.03em]",
  xl: "font-display text-[clamp(1.55rem,4.6vw,3rem)] leading-[1.55] tracking-[-0.03em]",
  lg: "font-display text-[clamp(1.35rem,3.4vw,1.875rem)] leading-[1.55] tracking-[-0.02em]",
  md: "font-display text-[clamp(1.2rem,2.6vw,1.5rem)] leading-[1.55] tracking-[-0.02em]",
  sm: "font-display text-[clamp(1.05rem,2.2vw,1.25rem)] leading-[1.55]",
};

export function Heading({
  as: Tag = "h2",
  size = "lg",
  className,
  children,
}: HeadingProps) {
  return <Tag className={cn(headingSizes[size], "overflow-visible text-soft", className)}>{children}</Tag>;
}

export function Eyebrow({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className={cn(
        "font-mono text-[0.68rem] uppercase tracking-[0.28em] text-gold",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function Lead({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("max-w-2xl text-base leading-relaxed text-cool sm:text-lg lg:text-xl", className)}>
      {children}
    </p>
  );
}

export function Body({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <p className={cn("text-base leading-relaxed text-cool", className)}>{children}</p>;
}

export function Caption({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("text-sm leading-relaxed text-muted", className)}>{children}</p>
  );
}
