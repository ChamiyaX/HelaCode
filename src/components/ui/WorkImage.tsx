import Image from "next/image";
import { cn } from "@/lib/cn";

type WorkImageProps = {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
};

/** Renders an uploaded screenshot at its real aspect ratio — no crop. */
export function WorkImage({ src, alt, priority, sizes = "100vw", className }: WorkImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      width={1920}
      height={1080}
      priority={priority}
      sizes={sizes}
      className={cn("h-auto w-full", className)}
      style={{ width: "100%", height: "auto" }}
    />
  );
}
