import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { ContactBrandIcon } from "@/components/brand/ContactIcons";
import { getPublicCatalog } from "@/lib/data/public";
import { getContactChannels } from "@/lib/contact";

export async function AboutSocial() {
  const catalog = await getPublicCatalog();
  const listed = getContactChannels(catalog.social, catalog.settings.studioEmail).filter(
    (profile) => profile.href,
  );
  if (!listed.length) return null;
  return (
    <section className="border-t border-white/[0.06] py-20 sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Social
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Follow the work. Start a conversation.
          </Heading>
        </Reveal>
        <ul className="mt-12 divide-y divide-white/[0.06] border-y border-white/[0.06]">
          {listed.map((profile, index) => (
            <Reveal key={profile.id} delay={index * 0.04}>
              <li>
                <a
                  href={profile.href}
                  rel={profile.href.startsWith("http") ? "noreferrer noopener" : undefined}
                  target={profile.href.startsWith("http") ? "_blank" : undefined}
                  className="group flex items-center justify-between gap-4 py-5 text-soft"
                >
                  <span className="inline-flex items-center gap-3 font-display text-2xl tracking-[-0.03em] sm:text-3xl group-hover:text-cyan">
                    <ContactBrandIcon name={profile.id} className="h-6 w-6 text-gold sm:h-7 sm:w-7" />
                    {profile.label}
                  </span>
                  <ArrowUpRight
                    className="size-5 text-cool transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan"
                    aria-hidden
                  />
                </a>
              </li>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
