import type { Metadata } from "next";
import { adminConfig } from "@/admin/config";
import { createMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const baseMetadata = createMetadata({
  title: adminConfig.name,
  description: "HelaCode administration. Separate from the public studio experience.",
  path: "/admin",
  noIndex: true,
});

export const metadata: Metadata = {
  ...baseMetadata,
  // Absolute so the site template does not append a second "HelaCode".
  title: { absolute: adminConfig.name, template: `%s · ${adminConfig.name}` },
  openGraph: undefined,
  twitter: undefined,
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full bg-obsidian text-soft">{children}</div>;
}
