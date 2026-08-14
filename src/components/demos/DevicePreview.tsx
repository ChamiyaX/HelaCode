import Image from "next/image";
import { cn } from "@/lib/cn";

type DevicePreviewProps = {
  src: string;
  alt: string;
};

export function DevicePreview({ src, alt }: DevicePreviewProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.7fr] lg:items-end">
      <figure>
          <div className="overflow-hidden border border-white/[0.06] bg-graphite shadow-soft">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
              <span className="size-2 rounded-full bg-coral/80" />
              <span className="size-2 rounded-full bg-amber/80" />
              <span className="size-2 rounded-full bg-obsidian/40" />
              <span className="ml-3 truncate font-mono text-[0.6rem] tracking-[0.12em] text-soft/40">
                preview
              </span>
            </div>
            <Image
              src={src}
              alt={alt}
              width={1920}
              height={1080}
              sizes="(max-width: 1024px) 100vw, 70vw"
              className="h-auto w-full"
              style={{ width: "100%", height: "auto" }}
            />
          </div>
        <figcaption className="mt-3 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-cool">
          Desktop
        </figcaption>
      </figure>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-1">
        <DeviceFrame label="Tablet" aspect="aspect-[4/5]" src={src} alt={alt} />
        <DeviceFrame label="Mobile" aspect="aspect-[9/16]" src={src} alt={alt} />
      </div>
    </div>
  );
}

function DeviceFrame({
  label,
  aspect,
  src,
  alt,
  className,
}: {
  label: string;
  aspect: string;
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <figure className={cn("w-full min-w-0", className)}>
      <div className={cn("relative overflow-hidden border border-white/[0.06] bg-graphite", aspect)}>
        <Image src={src} alt={alt} fill sizes="240px" className="object-contain bg-obsidian" />
      </div>
      <figcaption className="mt-2 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-cool">
        {label}
      </figcaption>
    </figure>
  );
}
