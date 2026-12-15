import type { PortableTextBlock, PortableTextReactComponents } from "@portabletext/react";
import { PortableText } from "@portabletext/react";
import { Calendar, Clock, RefreshCw, User } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { SanityImage } from "@/lib/sanity-image";
import { CoverImage } from "@/components/site/CoverImage";

export interface ArticleViewData {
  category: string;
  title: string;
  author: string;
  authorRole?: string | null;
  articleSource?: string | null;
  date: string;
  updatedAt?: string | null;
  readTime?: number | null;
  excerpt: string;
  mainImage?: SanityImage | null;
  content?: PortableTextBlock[] | null;
}

/** Article header, lead, hero image and body; shared by the article page and the Studio preview. */
export function ArticleView({ article, components }: { article: ArticleViewData; components: Partial<PortableTextReactComponents> }) {
  const caption = article.mainImage?.caption;
  const credit = article.mainImage?.credit;
  return (
    <>
      <header>
        <span className="mb-4 inline-block rounded-md bg-brand px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-brand-foreground">{article.category}</span>
        <h1 className="text-pretty text-3xl font-black leading-[1.1] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.75rem]">{article.title}</h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-5 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <User className="h-3.5 w-3.5" />
            {article.author}
            {article.authorRole && <span className="font-normal text-muted-foreground">· {article.authorRole}</span>}
          </span>
          {article.articleSource && (
            <span>
              Źródło: <span className="font-medium text-ink">{article.articleSource}</span>
            </span>
          )}
          {article.date && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <time dateTime={article.date} className="capitalize">{formatDate(article.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time>
            </span>
          )}
          {article.updatedAt && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" />
              Aktualizacja: {formatDate(article.updatedAt)}
            </span>
          )}
          {article.readTime ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {article.readTime} min czytania
            </span>
          ) : null}
        </div>
      </header>

      {/* Lead */}
      <p className="mt-6 text-pretty text-lg font-medium leading-relaxed text-ink sm:text-xl">{article.excerpt}</p>

      {/* Hero image with caption overlay */}
      <figure className="mt-7">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-muted">
          <CoverImage image={article.mainImage} alt={article.mainImage?.alt || article.title} width={1600} priority sizes="(max-width: 1024px) 100vw, 860px" placeholderLabel={article.category} />
          {(caption || credit) && (
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-3 pt-14 text-xs leading-snug text-white/90">
              {caption}
              {caption && credit ? ", " : ""}
              {credit && <span className="text-white/65">{credit}</span>}
            </figcaption>
          )}
        </div>
      </figure>

      {/* Body */}
      <div className="prose-article mt-8">
        <PortableText value={article.content ?? []} components={components} />
      </div>
    </>
  );
}
