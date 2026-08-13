import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

const steps = [
  { n: "01", label: "About", href: "/about" },
  { n: "02", label: "Work", href: "/work" },
  { n: "03", label: "Services", href: "/services" },
  { n: "04", label: "Packages", href: "/packages" },
  { n: "05", label: "Contact", href: "/contact" },
] as const;

export function HomeJourney() {
  return (
    <section aria-label="How to work with HelaCode" className="border-t border-white/[0.06] py-12 sm:py-16">
      <Container>
        <Reveal>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step) => (
              <li key={step.href}>
                <Link
                  href={step.href}
                  className="group flex min-h-11 items-baseline gap-3 text-soft hover:text-cyan"
                >
                  <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-amber">
                    {step.n}
                  </span>
                  <span className="text-sm tracking-[0.01em] underline-offset-4 group-hover:underline">
                    {step.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
