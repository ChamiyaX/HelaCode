const STORAGE_MARKER = "/storage/v1/object/public/";
const RENDER_MARKER = "/storage/v1/render/image/public/";

export function optimizeImageUrl(src: string, width = 1400) {
  if (!src.startsWith("http")) return src;
  try {
    const url = new URL(src);
    if (url.pathname.includes(RENDER_MARKER)) {
      url.searchParams.set("width", String(width));
      url.searchParams.set("quality", "75");
      url.searchParams.set("resize", "contain");
      return url.toString();
    }
    if (url.pathname.includes(STORAGE_MARKER)) {
      url.pathname = url.pathname.replace(STORAGE_MARKER, RENDER_MARKER);
      url.searchParams.set("width", String(width));
      url.searchParams.set("quality", "75");
      url.searchParams.set("resize", "contain");
      return url.toString();
    }
  } catch {
    return src;
  }
  return src;
}

export function storagePathFromPublicUrl(url: string) {
  const marker = "/storage/v1/object/public/media/";
  const index = url.indexOf(marker);
  if (index < 0) return null;
  return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
}
