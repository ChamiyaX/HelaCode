import { cn } from "@/lib/cn";

type ContainerProps = {
  as?: "div" | "section" | "article" | "header" | "footer" | "nav";
  width?: "default" | "narrow" | "wide";
  className?: string;
  children: React.ReactNode;
};

const widths = {
  default: "max-w-7xl",
  narrow: "max-w-3xl",
  wide: "max-w-[90rem]",
};

export function Container({
  as: Tag = "div",
  width = "default",
  className,
  children,
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full px-4 sm:px-8 lg:px-10",
        widths[width],
        className,
      )}
    >
      {children}
    </Tag>
  );
}
