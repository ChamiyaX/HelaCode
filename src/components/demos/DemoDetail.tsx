import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { CtaSection } from "@/components/ui/CtaSection";
import { DemoCard } from "@/components/ui/DemoCard";
import { DevicePreview } from "@/components/demos/DevicePreview";
import { contactInquiryPath } from "@/lib/inquiry";
import { formatDemoPrice } from "@/lib/demos";
import type { WebsiteDemo } from "@/types/content";

export function DemoDetail({ demo, demos }: { demo: WebsiteDemo; demos: WebsiteDemo[] }) {
  const related = demos.filter((item) => item.slug !== demo.slug && item.category === demo.category).slice(0, 2);
  const more = related.length > 0 ? related : demos.filter((item) => item.slug !== demo.slug).slice(0, 2);

  return (
    <main id="content" className="flex-1">
      <section className="bg-graphite pt-32 pb-10 text-soft sm:pt-36">
        <Container>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
            {demo.category}
            {demo.featured ? " · Featured demo" : " · Demo"}
          </p>
          <Heading as="h1" size="display" className="mt-4 text-soft">
            {demo.name}
          </Heading>
          <p className="mt-5 max-w-2xl text-lg text-soft/70">{demo.excerpt}</p>
          <p className="mt-8 font-display text-4xl text-amber">{formatDemoPrice(demo)}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Magnetic>
              <Button href={contactInquiryPath({ demo: demo.slug })} variant="accent" size="lg">
                Customize this website
              </Button>
            </Magnetic>
            {demo.liveUrl ? (
              <Button
                href={demo.liveUrl}
                variant="inverse"
                size="lg"
                target="_blank"
                rel="noreferrer noopener"
              >
                View live demo
              </Button>
            ) : null}
          </div>
        </Container>
      </section>

      <section className="bg-graphite pb-20">
        <Container>
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image
              src={demo.preview}
              alt={`${demo.name} preview`}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Concept
            </p>
            <Heading as="h2" size="lg" className="mt-4">
              What this website is for.
            </Heading>
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-8">
            <p className="text-lg leading-relaxed text-soft">{demo.concept}</p>
          </Reveal>
        </Container>
      </section>

      <section className="border-y border-white/[0.06] py-20 sm:py-28">
        <Container>
          <Reveal>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Features
            </p>
          </Reveal>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2">
            {demo.features.map((item, index) => (
              <Reveal key={item} delay={index * 0.04}>
                <li className="border-t border-white/[0.06] pt-5">
                  <p className="font-mono text-[0.65rem] text-amber">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-3 text-soft">{item}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <Reveal>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Responsive
            </p>
            <Heading as="h2" size="lg" className="mt-4 max-w-2xl">
              The same atmosphere, on every screen.
            </Heading>
          </Reveal>
          <div className="mt-12">
            <DevicePreview src={demo.preview} alt={`${demo.name} across devices`} />
          </div>
        </Container>
      </section>

      <section className="bg-graphite py-20 text-soft sm:py-28">
        <Container>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-amber">
            Technology
          </p>
          <ul className="mt-8 flex flex-wrap gap-3">
            {demo.technologies.map((item) => (
              <li
                key={item}
                className="border border-white/15 px-4 py-2 font-mono text-[0.7rem] uppercase tracking-[0.16em]"
              >
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid gap-16 lg:grid-cols-2">
          <Reveal>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              What’s included
            </p>
            <ul className="mt-6 space-y-3">
              {demo.included.map((item) => (
                <li key={item} className="border-t border-white/[0.06] pt-3 text-soft">
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              Customization
            </p>
            <ul className="mt-6 space-y-3">
              {demo.customization.map((item) => (
                <li key={item} className="border-t border-white/[0.06] pt-3 text-cool">
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        </Container>
      </section>

      <section className="border-t border-white/[0.06] py-16">
        <Container className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              Starting price
            </p>
            <p className="mt-2 font-display text-4xl text-cyan">{formatDemoPrice(demo)}</p>
            <p className="mt-2 text-sm text-cool">Tailored to your content, brand, and integrations.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            {demo.liveUrl ? (
              <Button href={demo.liveUrl} variant="secondary" target="_blank" rel="noreferrer noopener">
                View live demo
              </Button>
            ) : (
              <p className="self-center text-sm text-cool">Live preview forthcoming.</p>
            )}
            <Button href={contactInquiryPath({ demo: demo.slug })}>
              Customize this website
            </Button>
          </div>
        </Container>
      </section>

      {more.length > 0 ? (
        <section className="border-t border-white/[0.06] py-16 sm:py-24">
          <Container>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-cyan">
              More demos
            </p>
            <div className="mt-10 grid gap-10 md:grid-cols-2">
              {more.map((item) => (
                <DemoCard key={item.slug} demo={item} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <CtaSection
        eyebrow="Need something like this?"
        title="Choose how you want to start."
        description="I can restyle this system to your brand — or we start from a package that fits."
        ctaLabel="See services"
        ctaHref="/services"
        showPackagesLink={false}
      />
    </main>
  );
}
