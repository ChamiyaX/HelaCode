import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PageTransition } from "@/components/layout/PageTransition";
import { FloatingWhatsApp } from "@/components/layout/FloatingWhatsApp";
import { siteConfig } from "@/lib/site";
import type { SocialLinks } from "@/types/cms";
import type { PublicWhatsAppButton } from "@/lib/whatsapp";

export function SiteShell({
  children,
  email = siteConfig.contact.email,
  social = { ...siteConfig.profiles },
  whatsapp = null,
}: {
  children: React.ReactNode;
  email?: string;
  social?: SocialLinks;
  whatsapp?: PublicWhatsAppButton | null;
}) {
  return (
    <div className="flex min-h-full flex-col">
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <PageTransition>{children}</PageTransition>
      <Footer email={email} social={social} />
      {whatsapp ? <FloatingWhatsApp {...whatsapp} /> : null}
    </div>
  );
}
