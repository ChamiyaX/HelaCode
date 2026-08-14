import { ArrowUpRight } from "lucide-react";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { ContactBrandIcon } from "@/components/brand/ContactIcons";
import { getPublicCatalog } from "@/lib/data/public";
import { getContactChannels } from "@/lib/contact";

export async function ContactChannels() {
  const catalog = await getPublicCatalog();
  const channels = getContactChannels(catalog.social, catalog.settings.studioEmail);

  return (
    <aside>
      <Reveal>
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
          Direct
        </p>
        <Heading as="h2" size="md" className="mt-4">
          Other ways to reach me.
        </Heading>
        <p className="mt-3 text-sm leading-relaxed text-cool">
          Use the form, or contact me on a channel below when it is listed.
        </p>
      </Reveal>
      <ul className="mt-8 divide-y divide-white/[0.06] border-y border-white/[0.06]">
        {channels.filter((channel) => channel.href).map((channel) => (
          <li key={channel.id}>
            <a
              href={channel.href}
              rel={channel.href.startsWith("http") ? "noreferrer noopener" : undefined}
              target={channel.href.startsWith("http") ? "_blank" : undefined}
              className="group flex items-center justify-between gap-3 py-4 text-soft"
            >
              <span className="inline-flex items-center gap-3 font-display text-xl tracking-[-0.03em] group-hover:text-cyan">
                <ContactBrandIcon name={channel.id} className="h-5 w-5 text-gold" />
                {channel.label}
              </span>
              <ArrowUpRight className="size-4 text-cool group-hover:text-cyan" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
