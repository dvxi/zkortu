import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, Tag } from "lucide-react";
import { getAllArticleSlugs, getArticleBySlug, getPlayerProfileIndex, getRelatedArticles, getRenamedArticleSlug, getSiteSettings } from "@/lib/sanity";
import { resolveMatchBoxes } from "@/lib/match-boxes";
import { imageUrl } from "@/lib/sanity-image";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { slugify } from "@/lib/format";
import { ArticleCard } from "@/components/site/ArticleCard";
import ReadingProgress from "./ReadingProgress";
import SocialShare from "./SocialShare";
import Comments from "./Comments";
import { ArticleView } from "./ArticleView";
import { createArticleComponents } from "./PortableTextComponents";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllArticleSlugs();
  return slugs.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticleBySlug(id);
  if (!article) return { title: "Nie znaleziono artykułu" };
  const description = article.seoDescription || metaDescription(article.excerpt);
  const og = imageUrl(article.mainImage, 1200, 630);
  return {
    title: article.seoTitle || article.title,
    description,
    alternates: { canonical: `/aktualnosci/${article.id}` },
    openGraph: {
      type: "article",
      title: article.seoTitle || article.title,
      description,
      url: `${SITE_URL}/aktualnosci/${article.id}`,
      siteName: SITE_NAME,
      locale: "pl_PL",
      publishedTime: article.publishedAt || article.date,
      modifiedTime: article.updatedAt ?? undefined,
      authors: [article.author],
      tags: article.tags ?? undefined,
      images: og ? [{ url: og, width: 1200, height: 630, alt: article.mainImage?.alt || article.title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: article.seoTitle || article.title, description, images: og ? [og] : undefined },
  };
}

/** Lead as meta description: leads may run to 600+ characters, search results show ~160. */
function metaDescription(text: string | undefined): string | undefined {
  if (!text || text.length <= 160) return text;
  const cut = text.slice(0, 157);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 100 ? cut.lastIndexOf(" ") : cut.length).trimEnd()}…`;
}

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await getArticleBySlug(id);
  if (!article) {
    // the slug was changed after publishing: send old links to the current URL
    const renamed = await getRenamedArticleSlug(id);
    if (renamed) permanentRedirect(`/aktualnosci/${encodeURIComponent(renamed)}`);
    notFound();
  }

  const tags = article.tags ?? [];
  const [related, settings, matches, profiles] = await Promise.all([
    getRelatedArticles(id, tags, article.category),
    getSiteSettings(),
    resolveMatchBoxes(article.content),
    getPlayerProfileIndex(),
  ]);
  const components = createArticleComponents({ matches, profiles });
  const commentsEnabled = settings?.commentsEnabled !== false;
  const heroUrl = imageUrl(article.mainImage, 1600, 900);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt || article.date,
    dateModified: article.updatedAt ?? article.date,
    author: [{ "@type": "Person", name: article.author }],
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    image: heroUrl ? [heroUrl] : undefined,
    keywords: tags.join(", ") || undefined,
    mainEntityOfPage: `${SITE_URL}/aktualnosci/${article.id}`,
  };

  return (
    <>
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground" aria-label="Okruszki">
          <Link href="/aktualnosci" className="inline-flex items-center gap-1.5 font-semibold text-brand-strong hover:opacity-70">
            <ArrowLeft className="h-3.5 w-3.5" /> Aktualności
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate">{article.category}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <ArticleView article={article} components={components} />

            {/* Share + tags */}
            <div className="mt-10 border-t border-border pt-8">
              <p className="mb-3 text-sm font-semibold text-muted-foreground">Udostępnij:</p>
              <SocialShare title={article.title} />
            </div>
            {tags.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                {tags.map((tag) => (
                  <Link key={tag} href={`/tag/${slugify(tag)}`} className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-brand hover:text-ink">
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            <Comments articleSlug={article.id} enabled={commentsEnabled} />
          </div>

          {/* Sidebar */}
          <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="mb-3 text-[11px] font-black uppercase tracking-[0.18em] text-muted-foreground">Autor</p>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-black text-ink-foreground">
                  {article.author.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{article.author}</p>
                  {article.authorRole && <p className="text-xs text-muted-foreground">{article.authorRole}</p>}
                </div>
              </div>
            </div>

            {related.length > 0 && (
              <div>
                <h2 className="mb-3 text-[11px] font-black uppercase tracking-[0.18em] text-muted-foreground">{tags.length > 0 ? "Podobne artykuły" : "Przeczytaj również"}</h2>
                <div className="space-y-1">
                  {related.map((rel) => (
                    <ArticleCard key={rel._id} article={rel} variant="row" />
                  ))}
                </div>
              </div>
            )}

            <Link href="/aktualnosci" className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-sm font-semibold transition-colors hover:bg-muted">
              <ArrowLeft className="h-4 w-4" />
              Wszystkie aktualności
            </Link>
          </aside>
        </div>
      </article>
    </>
  );
}
