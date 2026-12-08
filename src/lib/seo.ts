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

/** Separator used in every browser tab title, e.g. "Services · HelaCode". */
export const TITLE_SEPARATOR = " · ";

/** Home page tab title: brand first, then what the site offers (kept under ~60 chars for search results). */
export const homeTitle = `${siteConfig.name}${TITLE_SEPARATOR}Websites, Web Apps & AI Chatbots in Sri Lanka`;

export function formatTitle(title: string) {
  if (title === siteConfig.name) return homeTitle;
  return `${title}${TITLE_SEPARATOR}${siteConfig.name}`;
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
  // Home keeps the brand share card; every other page shares its own title and summary.
  const shareTitle = isRoot ? siteConfig.shareTitle : fullTitle;
  const shareDescription = isRoot ? siteConfig.shareDescription : description;

  return {
    title: isRoot ? { absolute: fullTitle } : title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",
      images: [
        {
          url: imageUrl,
          alt: shareTitle,
          width: 687,
          height: 687,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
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
    default: homeTitle,
    template: `%s${TITLE_SEPARATOR}${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "HelaCode",
    "Chamidu Rathnayake",
    "AI chatbot",
    "AI chatbot Sri Lanka",
    "chatbot development",
    "Helixa AI",
    "WhatsApp AI chatbot",
    "WhatsApp customer support",
    "web developer",
    "web applications",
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
