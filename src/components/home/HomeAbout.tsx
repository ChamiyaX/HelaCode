import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { getPublicCatalog } from "@/lib/data/public";
import { isPlaceholder } from "@/lib/about";

export async function HomeAbout() {
  const { about } = await getPublicCatalog();
  const firstName = about.name.split(" ")[0] || "Chamidu";
  const heading = `I’m ${firstName} — the person behind HelaCode.`;
  const raw = !isPlaceholder(about.biography) ? about.biography : about.whatIDo;
  const story = raw.startsWith(heading) ? raw.slice(heading.length).trim() : raw;

  return (
    <section className="relative py-16 sm:py-20 lg:py-24 xl:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
      />
      <Container>
        <Reveal>
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16">
            <div className="max-w-2xl">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
                About Me
              </p>
              <Heading as="h2" size="xl" className="mt-4">
                I’m {firstName} — the person behind HelaCode.
              </Heading>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-cool sm:text-lg">
                {story}
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:justify-end">
              <Button href="/about" variant="secondary">
                More about me
              </Button>
              <Link href="/start" className="inline-flex min-h-11 items-center text-sm text-gold underline-offset-4 hover:underline">
                Start a project
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
