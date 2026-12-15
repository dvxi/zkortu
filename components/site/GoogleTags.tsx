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
      {(isGtm || isGtag) && <script dangerouslySetInnerHTML={{ __html: consentDefaults }} />}
      {isGtm && (
        // plain tag on purpose: the snippet must be in the server HTML (no @next/third-parties dependency)
        // eslint-disable-next-line @next/next/next-script-for-ga
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${TAG_ID}');`,
          }}
        />
      )}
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

/** Tag Manager fallback for browsers without JavaScript (first element of <body>). */
export function GoogleBodyTags() {
  if (!isGtm) return null;
  return (
    <noscript>
      <iframe src={`https://www.googletagmanager.com/ns.html?id=${TAG_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
    </noscript>
  );
}

/** "pub-…" for ads.txt, or null when AdSense is not configured. */
export function adsensePublisherId(): string | null {
  return isAdsense ? ADSENSE.replace(/^ca-/, "") : null;
}
