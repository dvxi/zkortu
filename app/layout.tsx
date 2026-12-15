import type { Metadata, Viewport } from "next";
import { Raleway } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteChrome } from "@/components/site/SiteChrome";
import { GoogleBodyTags, GoogleHeadTags } from "@/components/site/GoogleTags";
import { getSiteSettings } from "@/lib/sanity";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";

const raleway = Raleway({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "zkortu.pl – tenis na żywo: wyniki, rankingi, aktualności",
    template: "%s | zkortu.pl",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "pl_PL",
    url: SITE_URL,
    title: "zkortu.pl – tenis na żywo",
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#ee8232",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();
  return (
    <html lang="pl" className={`${raleway.variable} h-full antialiased`}>
      <head>
        <GoogleHeadTags />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <GoogleBodyTags />
        <SiteChrome>
          <SiteHeader logoUrl={settings?.logoUrl ?? null} />
        </SiteChrome>
        <main className="flex-1">{children}</main>
        <SiteChrome>
          <SiteFooter />
        </SiteChrome>
      </body>
    </html>
  );
}
