import type { Metadata, Viewport } from "next";
import { Figtree, JetBrains_Mono, Outfit } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { rootMetadata } from "@/lib/seo";
import "./globals.css";

const display = Outfit({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700"],
  display: "swap",
  adjustFontFallback: false,
});

const body = Figtree({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600"],
  display: "swap",
  adjustFontFallback: false,
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: "#0D0B0E",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-obsidian font-sans text-soft">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
