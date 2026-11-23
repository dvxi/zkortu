import { useDocumentOperation, type DocumentActionComponent } from "sanity";

interface ArticleSnapshot {
  publishedAt?: string;
  slug?: { current?: string };
  previousSlugs?: string[];
}

const warsawDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/**
 * Article "Publish" button:
 * - first publication stamps `publishedAt` and `date` with the moment of clicking Publish
 *   (a publishedAt set in the future is kept as a scheduled time);
 * - a changed slug is added to `previousSlugs`, so the old URL keeps redirecting.
 */
export function withArticlePublish(original: DocumentActionComponent): DocumentActionComponent {
  const ArticlePublishAction: DocumentActionComponent = (props) => {
    const { patch, publish } = useDocumentOperation(props.id, props.type);
    const result = original(props);
    if (!result) return result;
    return {
      ...result,
      onHandle: () => {
        const draft = props.draft as ArticleSnapshot | null;
        const published = props.published as ArticleSnapshot | null;
        const changes: Record<string, unknown> = {};
        if (draft && !published) {
          const now = new Date().toISOString();
          const at = draft.publishedAt && draft.publishedAt > now ? draft.publishedAt : now;
          changes.publishedAt = at;
          changes.date = warsawDate(at);
        }
        const oldSlug = published?.slug?.current;
        const newSlug = draft?.slug?.current;
        if (draft && oldSlug && newSlug && oldSlug !== newSlug) {
          changes.previousSlugs = [...new Set([...(draft.previousSlugs ?? []), oldSlug])].filter((s) => s !== newSlug);
        }
        if (Object.keys(changes).length) patch.execute([{ set: changes }]);
        publish.execute();
        props.onComplete();
      },
    };
  };
  ArticlePublishAction.action = original.action;
  ArticlePublishAction.displayName = "ArticlePublishAction";
  return ArticlePublishAction;
}
