import type { MetadataRoute } from "next";
import { publicRoutes } from "@/lib/routes";
import { getPublicCatalog } from "@/lib/data/public";
import { absoluteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getPublicCatalog();

  const core: MetadataRoute.Sitemap = [
    ...publicRoutes.map((route) => ({
      url: absoluteUrl(route.href),
      lastModified: new Date(),
      changeFrequency: route.href === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: route.href === "/" ? 1 : 0.7,
    })),
    {
      url: absoluteUrl("/start"),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
  ];

  const workPages: MetadataRoute.Sitemap = [
    ...catalog.projects.map((item) => item.slug),
    ...catalog.demos.map((item) => item.slug),
  ]
    .filter((slug, index, all) => all.indexOf(slug) === index)
    .map((slug) => ({
      url: absoluteUrl(`/work/${slug}`),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  return [...core, ...workPages];
}
