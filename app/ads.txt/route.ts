import { adsensePublisherId } from "@/components/site/GoogleTags";

// AdSense asks for /ads.txt listing the publisher; built from NEXT_PUBLIC_ADSENSE_CLIENT.
export function GET() {
  const pub = adsensePublisherId();
  if (!pub) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
