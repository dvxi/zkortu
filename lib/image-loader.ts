/**
 * next/image loader: images are resized by the Sanity image CDN instead of Vercel's
 * image optimizer (the Vercel Hobby quota ran out and new images answered 402).
 *
 * Sanity URLs built by lib/sanity-image.ts carry w/h/fit=crop; the loader swaps in the
 * width next/image asks for, keeps the aspect ratio, and never upscales past the
 * original (its size is in the file name: "<hash>-3840x2160.png").
 */
interface LoaderArgs {
  src: string;
  width: number;
  quality?: number;
}

export default function imageLoader({ src, width, quality }: LoaderArgs): string {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return src;
  }
  if (url.hostname === "cdn.sanity.io") {
    const original = url.pathname.match(/-(\d+)x(\d+)\.\w+$/);
    const maxWidth = original ? Number(original[1]) : Infinity;
    const target = Math.min(width, maxWidth);
    const w = Number(url.searchParams.get("w"));
    const h = Number(url.searchParams.get("h"));
    url.searchParams.set("w", String(target));
    if (w > 0 && h > 0) url.searchParams.set("h", String(Math.round((h * target) / w)));
    url.searchParams.set("q", String(quality ?? Number(url.searchParams.get("q") || 80)));
    url.searchParams.set("auto", "format");
    return url.toString();
  }
  // YouTube thumbnails come in fixed sizes; the parameter only satisfies next/image's
  // "loader uses width" check and is ignored by YouTube.
  if (/(^|\.)ytimg\.com$|^img\.youtube\.com$/.test(url.hostname)) {
    url.searchParams.set("w", String(width));
    return url.toString();
  }
  return src;
}
