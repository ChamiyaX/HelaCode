import type { NextConfig } from "next";

function supabaseImagePatterns() {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    {
      protocol: "https",
      hostname: "*.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
    {
      protocol: "https",
      hostname: "*.supabase.co",
      pathname: "/storage/v1/render/image/public/**",
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return patterns;

  try {
    const hostname = new URL(supabaseUrl).hostname;
    if (hostname && hostname !== "*.supabase.co") {
      patterns.unshift(
        {
          protocol: "https",
          hostname,
          pathname: "/storage/v1/object/public/**",
        },
        {
          protocol: "https",
          hostname,
          pathname: "/storage/v1/render/image/public/**",
        },
      );
    }
  } catch {
    // Env is present but not a URL yet — wildcard patterns still cover hosted projects.
  }

  return patterns;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error"] } : false,
  },
  async redirects() {
    return [
      { source: "/portfolio", destination: "/work", permanent: true },
      { source: "/portfolio/:slug", destination: "/work/:slug", permanent: true },
      { source: "/demos", destination: "/work?type=demos", permanent: true },
      { source: "/demos/:slug", destination: "/work/:slug", permanent: true },
      { source: "/packages/:slug", destination: "/packages", permanent: true },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: supabaseImagePatterns(),
  },
};

export default nextConfig;
