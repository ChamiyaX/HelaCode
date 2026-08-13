import Link from "next/link";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "inverse";
type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-maroon text-soft shadow-[0_10px_28px_-16px_rgb(139_30_63_/_0.55)] hover:bg-crimson hover:shadow-[0_12px_32px_-14px_rgb(181_42_80_/_0.5)] active:bg-[#7a1a37]",
  secondary:
    "border border-[rgb(247_243_238_/_0.1)] bg-transparent text-soft hover:border-[rgb(247_243_238_/_0.22)] hover:bg-white/[0.03]",
  ghost: "bg-transparent text-soft hover:text-gold",
  accent:
    "bg-maroon text-soft shadow-[0_10px_28px_-16px_rgb(139_30_63_/_0.55)] hover:bg-crimson",
  inverse:
    "border border-[rgb(247_243_238_/_0.14)] bg-transparent text-soft hover:border-gold/50 hover:bg-white/[0.03]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-sm",
  lg: "h-14 px-8 text-base",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps & {
  href: string;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children">;

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] touch-manipulation",
    "hover:-translate-y-px active:translate-y-0 motion-reduce:transform-none motion-reduce:hover:translate-y-0",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );

  if ("href" in props && props.href) {
    const { href, ...linkProps } = props;
    const isExternal =
      href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:");

    if (isExternal) {
      const externalRel = href.startsWith("http") ? "noreferrer noopener" : undefined;
      return (
        <a href={href} className={classes} rel={externalRel} {...linkProps}>
          {children}
        </a>
      );
    }

    return (
      <Link href={href} className={classes} {...linkProps}>
        {children}
      </Link>
    );
  }

  const buttonProps = props as ButtonAsButton;

  return (
    <button type={buttonProps.type ?? "button"} className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
