"use client";

import type { PortableTextBlock } from "@portabletext/react";
import { createClient } from "next-sanity";
import { useEffect, useMemo, useState } from "react";
import { ArticleView } from "@/app/aktualnosci/[id]/ArticleView";
import { createArticleComponents } from "@/app/aktualnosci/[id]/PortableTextComponents";
import { portableTextPlain } from "@/sanity/components/CharCount";
import type { SanityImage } from "@/lib/sanity-image";

type Doc = Record<string, unknown> & { content?: PortableTextBlock[] };
interface RefDoc {
  _id: string;
  _type: string;
  name?: string;
  slug?: string;
  countryCode?: string;
  apiPlayerKey?: string;
}

// published documents only (links, players): drafts arrive from the Studio itself
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  useCdn: true,
  perspective: "published",
});

const refId = (r: unknown) => ((r as { _ref?: string } | undefined)?._ref ?? "").replace(/^drafts\./, "");

function referencedIds(content: PortableTextBlock[] = []): string[] {
  const ids = new Set<string>();
  for (const b of content as unknown as Array<Record<string, unknown>>) {
    if (b._type === "block") for (const d of (b.markDefs as Array<Record<string, unknown>>) ?? []) if (d._type === "internalLink") ids.add(refId(d.reference));
    if (b._type === "matchBox") [refId(b.player1), refId(b.player2)].forEach((i) => i && ids.add(i));
  }
  ids.delete("");
  return [...ids].sort();
}

/** Same shape the article query produces: internal links and match box players resolved. */
function withRefs(content: PortableTextBlock[] = [], refs: Record<string, RefDoc>): PortableTextBlock[] {
  return (content as unknown as Array<Record<string, unknown>>).map((b) => {
    if (b._type === "block") {
      const markDefs = ((b.markDefs as Array<Record<string, unknown>>) ?? []).map((d) => {
        if (d._type !== "internalLink") return d;
        const r = refs[refId(d.reference)];
        return { ...d, refType: r?._type, slug: r?.slug };
      });
      return { ...b, markDefs };
    }
    if (b._type === "matchBox") return { ...b, p1: refs[refId(b.player1)] ?? null, p2: refs[refId(b.player2)] ?? null };
    return b;
  }) as unknown as PortableTextBlock[];
}

export function ArticlePreview() {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [refs, setRefs] = useState<Record<string, RefDoc>>({});

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "zkortu-preview") return;
      setDoc(e.data.doc as Doc);
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: "zkortu-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const idsKey = referencedIds(doc?.content).join(",");
  useEffect(() => {
    const ids = idsKey ? idsKey.split(",") : [];
    if (ids.length === 0 || ids.every((i) => refs[i])) return;
    let active = true;
    client
      .fetch<RefDoc[]>(`*[_id in $ids]{ _id, _type, name, "slug": slug.current, countryCode, apiPlayerKey }`, { ids })
      .then((list) => active && setRefs((prev) => ({ ...prev, ...Object.fromEntries(list.map((r) => [r._id, r])) })))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [idsKey, refs]);

  const components = useMemo(() => createArticleComponents(), []);

  if (!doc) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">Podgląd pojawi się po otwarciu artykułu w panelu redakcji.</p>;
  }

  const content = withRefs(doc.content, refs);
  const words = portableTextPlain(content).split(/\s+/).filter(Boolean).length;
  const str = (k: string) => (typeof doc[k] === "string" ? (doc[k] as string) : "");
  return (
    <article className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <p className="mb-6 rounded-xl border border-brand/40 bg-brand-soft px-4 py-2 text-xs font-semibold text-ink">
        Podgląd szkicu: tak artykuł będzie wyglądał po publikacji. Box meczu pokazuje tu wynik zapisany przy wyborze; na stronie aktualizuje się sam.
      </p>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <ArticleView
            article={{
              category: str("category"),
              title: str("title") || "Bez tytułu",
              author: str("author"),
              authorRole: str("authorRole") || null,
              articleSource: str("articleSource") || null,
              date: str("date"),
              updatedAt: str("updatedAt") || null,
              readTime: (doc.readTime as number | undefined) || Math.max(1, Math.round(words / 200)),
              excerpt: str("excerpt"),
              mainImage: (doc.mainImage as SanityImage | undefined) ?? null,
              content,
            }}
            components={components}
          />
        </div>
      </div>
    </article>
  );
}
