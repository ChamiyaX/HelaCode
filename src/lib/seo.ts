import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";

type CreateMetadataInput = {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
  image?: string;
};

export function absoluteUrl(path = "/") {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalized, siteConfig.url).toString();
}

export function formatTitle(title: string) {
  if (title === siteConfig.name) {
    return `${siteConfig.name} · ${siteConfig.tagline}`;
  }

  return `${title} · ${siteConfig.name}`;
}

export function createMetadata({
  title,
  description,
  path = "/",
  noIndex = false,
  image = siteConfig.ogImage,
}: CreateMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = formatTitle(title);
  const imageUrl = image.startsWith("http") ? image : absoluteUrl(image);
  const isRoot = path === "/";

  return {
    title: isRoot ? { absolute: fullTitle } : title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: siteConfig.shareTitle,
      description: siteConfig.shareDescription,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",
      images: [
        {
          url: imageUrl,
          alt: siteConfig.shareTitle,
          width: 687,
          height: 687,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteConfig.shareTitle,
      description: siteConfig.shareDescription,
      images: [imageUrl],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    referrer: "origin-when-cross-origin",
    formatDetection: {
      telephone: false,
      email: false,
      address: false,
    },
  };
}

export const rootMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: formatTitle(siteConfig.name),
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "HelaCode",
    "Chamidu Rathnayake",
    "web developer",
    "creative developer",
    "personal portfolio",
    "Sri Lanka",
  ],
  authors: [{ name: siteConfig.personName }],
  creator: siteConfig.personName,
  icons: {
    icon: `${siteConfig.logo.src}?v=${siteConfig.logo.version}`,
    apple: `${siteConfig.logo.src}?v=${siteConfig.logo.version}`,
  },
  openGraph: {
    title: siteConfig.shareTitle,
    description: siteConfig.shareDescription,
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: "website",
    images: [{ url: siteConfig.ogImage, alt: siteConfig.shareTitle, width: 687, height: 687, type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.shareTitle,
    description: siteConfig.shareDescription,
    images: [siteConfig.ogImage],
  },
};
