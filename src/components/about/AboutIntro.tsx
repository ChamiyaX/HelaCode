import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { OwnerPortrait } from "@/components/brand/OwnerPortrait";
import { getPublicCatalog } from "@/lib/data/public";
import { isPlaceholder } from "@/lib/about";

export async function AboutIntro() {
  const { about: aboutProfile } = await getPublicCatalog();
  const showName = !isPlaceholder(aboutProfile.name);
  const showLocation = !isPlaceholder(aboutProfile.basedIn);
  const biography = isPlaceholder(aboutProfile.biography) ? null : aboutProfile.biography;

  return (
    <section className="py-16 sm:py-24 lg:py-28">
      <Container className="grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="w-full min-w-0 lg:col-span-5">
          <OwnerPortrait
            src={aboutProfile.portrait}
            alt={aboutProfile.portraitAlt}
            variant="editorial"
            className="w-full max-w-md"
          />
          <div className="mt-4 flex max-w-md items-center justify-between gap-4">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cyan">
              {aboutProfile.role}
            </p>
            <span className="h-px w-12 bg-amber" aria-hidden />
          </div>
        </div>

        <div className="space-y-10 lg:col-span-7 lg:pt-6">
          <Reveal>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Introduction
            </p>
            <Heading as="h2" size="lg" className="mt-4">
              {showName ? aboutProfile.name : "The person holding the craft."}
            </Heading>
            {showLocation ? (
              <p className="mt-3 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-cool">
                {aboutProfile.basedIn}
              </p>
            ) : null}
          </Reveal>

          <Reveal delay={0.08}>
            <p className="text-lg leading-relaxed text-soft">
              {biography ?? aboutProfile.whatIDo}
            </p>
          </Reveal>

          <div className="grid gap-8 sm:grid-cols-2">
            <Reveal delay={0.1}>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                What I do
              </p>
              <p className="mt-3 leading-relaxed text-cool">{aboutProfile.whatIDo}</p>
            </Reveal>
            <Reveal delay={0.14}>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
                What I care about
              </p>
              <p className="mt-3 leading-relaxed text-cool">{aboutProfile.careAbout}</p>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
