import { JsonLd } from "@/components/seo/JsonLd";
import { CatalogProvider } from "@/components/providers/CatalogProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { getPublicCatalog } from "@/lib/data/public";

export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getPublicCatalog();

  return (
    <CatalogProvider catalog={catalog}>
      <JsonLd />
      <SiteShell email={catalog.settings.studioEmail} social={catalog.social} whatsapp={catalog.whatsapp}>
        {children}
      </SiteShell>
    </CatalogProvider>
  );
}
