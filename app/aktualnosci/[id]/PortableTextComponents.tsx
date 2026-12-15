import Image from "next/image";
import Link from "next/link";
import type { PortableTextReactComponents } from "@portabletext/react";
import { imageUrl, type SanityImage } from "@/lib/sanity-image";
import EmbedBlock from "./EmbedBlock";
import type { MatchBoxValue } from "@/lib/article-blocks";
import type { PlayerProfileLink } from "@/lib/sanity";
import type { LiveMatch } from "@/lib/types";
import { LiveCta } from "@/components/site/LiveCta";
import { MatchBox } from "@/components/site/MatchBox";
import { TableBlock, type TableBlockValue } from "@/components/site/TableBlock";

const INTERNAL_PATHS: Record<string, string> = { article: "/aktualnosci", player: "/zawodnicy", page: "/strona" };

/** Path of a resolved internal link; null when the target was deleted or unpublished. */
function internalHref(value: { refType?: string; slug?: string } | undefined): string | null {
  const base = value?.refType ? INTERNAL_PATHS[value.refType] : undefined;
  return base && value?.slug ? `${base}/${value.slug}` : null;
}

interface LegacyBlock {
  type?: "lead" | "paragraph" | "heading" | "quote";
  text?: string;
  quoteAuthor?: string;
}

export interface ArticleBlockData {
  /** fresh API data for match boxes, by block _key (article page only) */
  matches?: Record<string, LiveMatch | null>;
  profiles?: Record<string, PlayerProfileLink>;
}

export function createArticleComponents(data: ArticleBlockData = {}): Partial<PortableTextReactComponents> {
  return {
    ...articleComponents,
    types: {
      ...articleComponents.types,
      matchBox: ({ value }: { value: MatchBoxValue }) => <MatchBox value={value} live={data.matches?.[value._key]} profiles={data.profiles} />,
    },
  };
}

export const articleComponents: Partial<PortableTextReactComponents> = {
  block: {
    normal: ({ children }) => <p className="text-foreground/85">{children}</p>,
    lead: ({ children }) => <p className="text-xl font-medium leading-relaxed text-ink">{children}</p>,
    h2: ({ children }) => <h2 className="text-ink">{children}</h2>,
    h3: ({ children }) => <h3 className="text-ink">{children}</h3>,
    blockquote: ({ children }) => <blockquote className="text-ink/85">{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul>{children}</ul>,
    number: ({ children }) => <ol>{children}</ol>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-bold text-ink">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    underline: ({ children }) => <span className="underline underline-offset-4">{children}</span>,
    link: ({ value, children }) => {
      const href: string = value?.href ?? "#";
      const external = /^https?:\/\//.test(href) && !href.includes("zkortu.pl");
      return (
        <a href={href} target={value?.blank || external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
          {children}
        </a>
      );
    },
    internalLink: ({ value, children }) => {
      const href = internalHref(value);
      return href ? <Link href={href}>{children}</Link> : <>{children}</>;
    },
  },
  types: {
    image: ({ value }: { value: SanityImage }) => {
      const src = imageUrl(value, 1400);
      if (!src) return null;
      return (
        <figure>
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-muted">
            <Image src={src} alt={value.alt || value.caption || ""} fill sizes="(max-width: 768px) 100vw, 720px" className="object-cover" />
          </div>
          {(value.caption || value.credit) && (
            <figcaption>
              {value.caption}
              {value.caption && value.credit ? ", " : ""}
              {value.credit && <span className="opacity-80">{value.credit}</span>}
            </figcaption>
          )}
        </figure>
      );
    },
    embed: ({ value }: { value: { html?: string; caption?: string } }) => (value?.html ? <EmbedBlock html={value.html} caption={value.caption} /> : null),
    table: ({ value }: { value: TableBlockValue }) => <TableBlock value={value} />,
    liveCta: ({ value }: { value: { label?: string } }) => <LiveCta label={value?.label || undefined} className="article-widget not-prose" />,
    matchBox: ({ value }: { value: MatchBoxValue }) => <MatchBox value={value} />,
    // legacy "contentBlock" objects from the first content model
    contentBlock: ({ value }: { value: LegacyBlock }) => {
      switch (value?.type) {
        case "lead":
          return <p className="text-xl font-medium leading-relaxed text-ink">{value.text}</p>;
        case "heading":
          return <h2 className="text-ink">{value.text}</h2>;
        case "quote":
          return (
            <blockquote>
              <p>{value.text}</p>
              {value.quoteAuthor && <cite className="mt-2 block text-sm font-semibold not-italic text-brand-strong">— {value.quoteAuthor}</cite>}
            </blockquote>
          );
        default:
          return <p className="text-foreground/85">{value?.text}</p>;
      }
    },
  },
  unknownType: () => null,
};

export const pageComponents: Partial<PortableTextReactComponents> = {
  ...articleComponents,
  types: { ...articleComponents.types },
};
