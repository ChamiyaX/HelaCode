import Image from "next/image";
import Link from "next/link";
import { Heading, Caption } from "@/components/ui/Typography";
import { demoPath } from "@/lib/routes";
import { formatDemoPrice } from "@/lib/demos";
import type { WebsiteDemo } from "@/types/content";
import { cn } from "@/lib/cn";

type DemoCardProps = {
  demo: WebsiteDemo;
  featured?: boolean;
  className?: string;
};

export function DemoCard({ demo, featured = false, className }: DemoCardProps) {
  return (
    <Link
      href={demoPath(demo.slug)}
      className={cn(
        "group block min-w-0",
        featured ? "lg:col-span-2" : "",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden bg-graphite",
          "aspect-[16/10]",
        )}
      >
        <Image
          src={demo.preview}
          alt={`${demo.name} website preview`}
          fill
          sizes={featured ? "(max-width: 1024px) 100vw, 70vw" : "(max-width: 768px) 100vw, 50vw"}
          className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-90" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-amber">
              {demo.category}
              {demo.featured ? " · Featured" : ""}
            </p>
            <Heading as="h3" size={featured ? "md" : "sm"} className="mt-2 text-soft">
              {demo.name}
            </Heading>
          </div>
          <p className="hidden font-mono text-xs text-soft/80 sm:block">
            {formatDemoPrice(demo)}
          </p>
        </div>
      </div>
      <Caption className="mt-4">{demo.excerpt}</Caption>
    </Link>
  );
}
