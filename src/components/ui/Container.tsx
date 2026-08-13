import { cn } from "@/lib/cn";

type ContainerProps = {
  as?: "div" | "section" | "article" | "header" | "footer" | "nav";
  width?: "default" | "narrow" | "wide";
  className?: string;
  children: React.ReactNode;
};

const widths = {
  default: "max-w-[82.5rem]",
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
        "mx-auto w-full px-4 sm:px-8 lg:px-10 xl:px-12 min-[1920px]:px-20",
        widths[width],
        className,
      )}
    >
      {children}
    </Tag>
  );
}
