/**
 * Google tag (GA4 / Google Ads / Tag Manager) and AdSense, configured by env vars:
 *   NEXT_PUBLIC_GOOGLE_TAG_ID   "G-…", "GT-…" or "AW-…" (gtag.js) or "GTM-…" (Tag Manager)
 *   NEXT_PUBLIC_ADSENSE_CLIENT  "ca-pub-…"
 * Rendered as plain tags in <head> so Google's site verification finds them in the HTML.
 * Consent Mode v2 starts with everything denied (EU); a consent banner such as AdSense's
 * "Privacy & messaging" GDPR message grants it.
 */
const TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID?.trim() || "";
const ADSENSE = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || "";

const isGtm = /^GTM-[A-Z0-9]+$/i.test(TAG_ID);
const isGtag = /^(G|GT|AW|DC)-[A-Z0-9]+$/i.test(TAG_ID);
const isAdsense = /^ca-pub-\d+$/.test(ADSENSE);

const consentDefaults = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`;

export function GoogleHeadTags() {
  if (!isGtm && !isGtag && !isAdsense) return null;
  return (
    <>
      {/* the snippet from the Google tag setup for this container, plus the consent defaults */}
      {isGtm && <script async src={`https://www.googletagmanager.com/gtm.js?id=${TAG_ID}`} />}
      {(isGtm || isGtag) && <script dangerouslySetInnerHTML={{ __html: consentDefaults }} />}
      {isGtm && <script dangerouslySetInnerHTML={{ __html: "gtag('js',new Date());" }} />}
      {isGtag && (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`} />
          <script dangerouslySetInnerHTML={{ __html: `gtag('js',new Date());gtag('config','${TAG_ID}');` }} />
        </>
      )}
      {isAdsense && <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}`} crossOrigin="anonymous" />}
    </>
  );
}

/** "pub-…" for ads.txt, or null when AdSense is not configured. */
export function adsensePublisherId(): string | null {
  return isAdsense ? ADSENSE.replace(/^ca-/, "") : null;
}
