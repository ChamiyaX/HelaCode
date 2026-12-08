import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /admin is deliberately not listed: naming it here would advertise it.
      // The admin area sends X-Robots-Tag: noindex and is hidden behind ADMIN_ENTRY_KEY.
      disallow: ["/portal", "/api/"],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
