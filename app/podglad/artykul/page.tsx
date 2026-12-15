import type { Metadata } from "next";
import { ArticlePreview } from "./ArticlePreview";

export const metadata: Metadata = { title: "Podgląd artykułu", robots: { index: false, follow: false } };

/** Studio "Podgląd" tab target; renders whatever draft the Studio sends over postMessage. */
export default function ArticlePreviewPage() {
  return <ArticlePreview />;
}
