import Image, { type ImageProps } from "next/image";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/cn";

type LogoSize = "nav" | "sm" | "md" | "lg" | "hero" | "loader";

const sizeMap: Record<LogoSize, string> = {
  nav: "h-8 w-auto max-h-8 max-w-10 object-contain sm:h-9 sm:max-h-9 sm:max-w-11 md:h-10 md:max-h-10 md:max-w-12",
  sm: "h-12 w-auto max-w-[7rem] sm:h-16 sm:max-w-none",
  md: "h-14 w-auto max-w-[8rem] sm:h-[4.5rem] sm:max-w-none",
  lg: "h-20 w-auto max-w-[11rem] sm:h-28 sm:max-w-none",
  hero: "h-16 w-auto max-w-[min(72vw,13rem)] sm:h-24 sm:max-w-[16rem]",
  loader: "h-36 w-auto max-w-[min(78vw,16rem)] sm:h-56 sm:max-w-[20rem]",
};

type HelaCodeLogoProps = {
  size?: LogoSize;
  priority?: boolean;
  /** Subtle lighting so dark ink reads on obsidian — does not alter the asset. */
  onDark?: boolean;
  className?: string;
  alt?: string;
} & Omit<Partial<ImageProps>, "src" | "alt" | "width" | "height" | "priority">;

export function HelaCodeLogo({
  size = "md",
  priority = false,
  onDark = true,
  className,
  alt = siteConfig.logo.alt,
  ...imageProps
}: HelaCodeLogoProps) {
  return (
    <Image
      src={`${siteConfig.logo.src}?v=${siteConfig.logo.version}`}
      alt={alt}
      width={siteConfig.logo.width}
      height={siteConfig.logo.height}
      priority={priority}
      quality={100}
      unoptimized
      sizes="(max-width: 640px) 140px, 220px"
      className={cn(
        "max-w-full shrink-0 bg-transparent object-contain",
        sizeMap[size],
        onDark && "helacode-logo-on-dark",
        className,
      )}
      {...imageProps}
    />
  );
}
