import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { cn } from "@/lib/cn";

type PageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
  className?: string;
};

export function PageShell({
  eyebrow,
  title,
  description,
  children,
  className,
}: PageShellProps) {
  return (
    <main id="content" className={cn("flex-1 pt-20 pb-24 sm:pt-24 sm:pb-32", className)}>
      <Container className="space-y-16">
        <SectionHeader as="h1" eyebrow={eyebrow} title={title} description={description} />
        {children}
      </Container>
    </main>
  );
}
