import { adminConfig } from "@/admin/config";
import { createMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: adminConfig.name,
  description: "HelaCode administration. Separate from the public studio experience.",
  path: "/admin",
  noIndex: true,
});

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full bg-obsidian text-soft">{children}</div>;
}
