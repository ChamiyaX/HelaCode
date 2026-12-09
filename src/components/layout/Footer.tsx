import Link from "next/link";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { ContactBrandIcon } from "@/components/brand/ContactIcons";
import { Container } from "@/components/ui/Container";
import { footerNav, legalNav } from "@/lib/routes";
import { siteConfig } from "@/lib/site";
import type { SocialLinks } from "@/types/cms";

const socialLabels: { key: keyof SocialLinks; label: string }[] = [
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "facebook", label: "Facebook" },
  { key: "github", label: "GitHub" },
  { key: "whatsapp", label: "WhatsApp" },
];

const linkClass =
  "inline-flex min-h-11 items-center gap-2.5 text-sm text-soft hover:text-cyan [&>svg]:text-gold";

export function Footer({ email, social }: { email: string; social: SocialLinks }) {
  const links = socialLabels
    .map((item) => ({ key: item.key, label: item.label, href: social[item.key].trim() }))
    .filter((item) => item.href);
  return (
    <footer className="border-t border-white/[0.06] bg-obsidian">
      <Container className="grid gap-10 py-14 sm:gap-12 sm:py-20 lg:grid-cols-[1.4fr_0.8fr_0.9fr]">
        <div className="max-w-sm space-y-5">
          <Link href="/" aria-label="HelaCode home" className="inline-flex bg-transparent">
            <HelaCodeLogo size="md" />
          </Link>
          <p className="text-sm leading-relaxed text-cool">
            Websites, web apps, and AI chatbots — built by Chamidu Rathnayake.
          </p>
        </div>

        {/* Desktop only: phones and tablets already have the menu in the header. */}
        <div className="hidden lg:block">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cyan">
            Navigate
          </p>
          <ul className="mt-4 space-y-3">
            {footerNav.map((item) => (
              <li key={item.href}>
                {item.href.startsWith("http") ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 items-center text-sm text-soft hover:text-cyan"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link href={item.href} className="inline-flex min-h-11 items-center text-sm text-soft hover:text-cyan">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cyan">
            Contact
          </p>
          <ul className="mt-4 space-y-3">
            {email.trim() ? (
              <li>
                <a
                  href={`mailto:${email}`}
                  className={linkClass}
                >
                  <ContactBrandIcon name="email" />
                  {email}
                </a>
              </li>
            ) : (
              <li>
                <Link href="/contact" className="inline-flex min-h-11 items-center text-sm text-soft hover:text-cyan">
                  Let’s Talk
                </Link>
              </li>
            )}
            {links.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className={linkClass}
                  rel={item.href.startsWith("http") ? "noreferrer noopener" : undefined}
                >
                  <ContactBrandIcon name={item.key} />
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      <Container className="flex flex-col gap-2 border-t border-white/[0.06] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-cool">
          © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
        </p>
        <ul className="flex flex-wrap gap-x-6">
          {legalNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="inline-flex min-h-11 items-center text-xs text-cool hover:text-cyan">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </footer>
  );
}
