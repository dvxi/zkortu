import { createElement } from "react";
import { FileSearch } from "lucide-react";
import { defineField } from "sanity";

const InternalLinkIcon = () => createElement(FileSearch, { size: "1em", strokeWidth: 2 });

/**
 * Portable Text annotation: link to a player profile, an article or an info page.
 * The reference field is a search box over those documents, so editors pick the target
 * by name or headline instead of pasting URLs. Weak references: deleting the target is
 * allowed and the link then renders as plain text.
 */
export const internalLinkAnnotation = {
  name: "internalLink",
  type: "object",
  title: "Link do zawodnika / artykułu",
  icon: InternalLinkIcon,
  fields: [
    defineField({
      name: "reference",
      title: "Wyszukaj zawodnika, artykuł lub stronę",
      type: "reference",
      to: [{ type: "player" }, { type: "article" }, { type: "page" }],
      weak: true,
      options: { disableNew: true },
      description: "Wpisz nazwisko zawodnika albo fragment tytułu artykułu.",
      validation: (r) => r.required(),
    }),
  ],
};
