import type { Metadata } from "next";
import Link from "next/link";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { SessionExpiryWarning } from "@/components/security/SessionExpiryWarning";

export const metadata: Metadata = {
  title: {
    absolute: "Client Portal · HelaCode",
    template: "%s · Client Portal · HelaCode",
  },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-obsidian text-soft">
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-80"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at top, rgb(29 24 28 / 0.9), transparent 55%), linear-gradient(180deg, #0d0b0e 0%, #151217 100%)",
        }}
      />
      <header className="border-b border-white/[0.06] bg-obsidian/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <Link href="/portal/project" className="flex min-h-11 items-center gap-3" aria-label="Portal dashboard">
            <HelaCodeLogo size="sm" onDark className="h-9 w-auto" />
          </Link>
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-gold sm:text-[0.65rem] sm:tracking-[0.22em]">
            Client Portal
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl overflow-x-clip px-4 py-6 sm:px-6 sm:py-12">{children}</main>
      <SessionExpiryWarning
        sessionEndpoint="/api/portal/session"
        logoutEndpoint="/api/portal/logout"
        loginHref="/portal"
      />
    </div>
  );
}
