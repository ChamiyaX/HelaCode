import { Eyebrow, Heading, Lead } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
  size?: "display" | "xl" | "lg";
  className?: string;
};

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
  as = "h2",
  size = "xl",
  className,
}: SectionHeaderProps) {
  return (
    <header
      className={cn(
        "max-w-3xl space-y-4",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Heading as={as} size={size}>
        {title}
      </Heading>
      {description ? (
        <Lead className={align === "center" ? "mx-auto" : undefined}>{description}</Lead>
      ) : null}
    </header>
  );
}
