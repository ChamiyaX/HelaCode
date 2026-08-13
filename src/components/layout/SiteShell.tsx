import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PageTransition } from "@/components/layout/PageTransition";
import { siteConfig } from "@/lib/site";
import type { SocialLinks } from "@/types/cms";

export function SiteShell({
  children,
  email = siteConfig.contact.email,
  social = { ...siteConfig.profiles },
}: {
  children: React.ReactNode;
  email?: string;
  social?: SocialLinks;
}) {
  return (
    <div className="flex min-h-full flex-col">
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <PageTransition>{children}</PageTransition>
      <Footer email={email} social={social} />
    </div>
  );
}
