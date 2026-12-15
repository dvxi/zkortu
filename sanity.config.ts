import { defineConfig } from "sanity";
import { structureTool, type StructureResolver } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./sanity/schemaTypes";
import { withArticlePublish } from "./sanity/publishArticle";
import { ArticlePreviewPane } from "./sanity/components/ArticlePreviewPane";

const SINGLETONS = new Set(["siteSettings"]);

const structure: StructureResolver = (S) =>
  S.list()
    .title("Treść")
    .items([
      S.listItem()
        .title("Ustawienia serwisu")
        .id("siteSettings")
        .child(S.document().schemaType("siteSettings").documentId("siteSettings").title("Ustawienia serwisu")),
      S.divider(),
      S.documentTypeListItem("article").title("Artykuły"),
      S.listItem()
        .title("Komentarze")
        .child(
          S.list()
            .title("Komentarze")
            .items([
              S.listItem()
                .title("Do moderacji")
                .child(
                  S.documentList()
                    .title("Do moderacji")
                    .filter('_type == "comment" && approved != true')
                    .defaultOrdering([{ field: "createdAt", direction: "desc" }]),
                ),
              S.listItem()
                .title("Zatwierdzone")
                .child(
                  S.documentList()
                    .title("Zatwierdzone")
                    .filter('_type == "comment" && approved == true')
                    .defaultOrdering([{ field: "createdAt", direction: "desc" }]),
                ),
            ]),
        ),
      S.documentTypeListItem("tournament").title("Kalendarz turniejów"),
      S.listItem()
        .title("Zawodnicy")
        .child(
          S.list()
            .title("Zawodnicy")
            .items([
              S.listItem().title("Polki i Polacy").child(S.documentList().title("Polki i Polacy").filter('_type == "player" && countryCode == "PL"').defaultOrdering([{ field: "name", direction: "asc" }])),
              S.listItem().title("WTA").child(S.documentList().title("WTA").filter('_type == "player" && tour == "WTA"').defaultOrdering([{ field: "name", direction: "asc" }])),
              S.listItem().title("ATP").child(S.documentList().title("ATP").filter('_type == "player" && tour == "ATP"').defaultOrdering([{ field: "name", direction: "asc" }])),
              S.divider(),
              S.documentTypeListItem("player").title("Wszyscy"),
            ]),
        ),
      S.documentTypeListItem("video").title("Wideo"),
      S.documentTypeListItem("page").title("Strony informacyjne"),
      S.divider(),
      S.documentTypeListItem("juniorPlayer").title("Zawodnicy juniorscy"),
    ]);

export default defineConfig({
  name: "zkortu",
  title: "zkortu.pl — CMS",
  basePath: "/studio",

  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",

  plugins: [
    structureTool({
      structure,
      // articles get a "Podgląd" tab next to the form (open it in a split pane to watch while typing)
      defaultDocumentNode: (S, { schemaType }) =>
        schemaType === "article" ? S.document().views([S.view.form(), S.view.component(ArticlePreviewPane).title("Podgląd")]) : S.document(),
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
    // singletons cannot be created from the "new document" menu
    templates: (templates) => templates.filter((t) => !SINGLETONS.has(t.schemaType)),
  },
  document: {
    actions: (actions, ctx) => {
      if (SINGLETONS.has(ctx.schemaType)) return actions.filter((a) => !["unpublish", "delete", "duplicate"].includes(a.action ?? ""));
      if (ctx.schemaType === "article") return actions.map((a) => (a.action === "publish" ? withArticlePublish(a) : a));
      return actions;
    },
  },
});
