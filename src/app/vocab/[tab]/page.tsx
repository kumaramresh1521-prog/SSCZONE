import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo-store";
import {
  getVocabConfigAsync,
  getVocabItemsAsync,
  getVocabDailyQuizAsync,
  getVocabDailyQuizSetsAsync,
  selectDailyRotatedItems,
} from "@/lib/vocab-store";
import { resolveVocabRoute, STATIC_VOCAB_ROUTES } from "@/lib/vocab-routes";
import VocabClient from "../VocabClient";

export const revalidate = 60;

export function generateStaticParams() {
  return STATIC_VOCAB_ROUTES.filter((r) => r.indexable).map((r) => ({ tab: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tab: string }>;
}): Promise<Metadata> {
  const { tab } = await params;
  const config = await getVocabConfigAsync();
  const route = resolveVocabRoute(tab, config);
  if (!route) {
    return {
      title: "Vocabulary Chapter Not Found",
      robots: { index: false, follow: false },
    };
  }

  const meta = await buildPageMetadata(`/vocab/${route.slug}`, {
    title: route.seoTitle,
    description: route.seoDescription,
    keywords: route.keywords,
  });

  if (!route.indexable) {
    return {
      ...meta,
      robots: { index: false, follow: false },
    };
  }
  return meta;
}

export default async function VocabChapterPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  const [config, all, allQuiz, allQuizSets] = await Promise.all([
    getVocabConfigAsync(),
    getVocabItemsAsync(),
    getVocabDailyQuizAsync(),
    getVocabDailyQuizSetsAsync(),
  ]);

  const route = resolveVocabRoute(tab, config);
  if (!route) {
    notFound();
  }

  const selected = selectDailyRotatedItems(all, config, {
    mode: route.loadFull ? "full" : "auto",
  });
  const activeQuiz = allQuiz.filter((x) => x && x.active !== false);
  const activeQuizSets = allQuizSets
    .map((s) => ({ ...s, questions: s.questions.filter((x) => x && x.active !== false) }))
    .filter((s) => s.questions.length > 0);

  const schemaItems =
    route.view === "list" && route.listKind === "type"
      ? selected.items
          .filter((x) => x.type === route.listValue)
          .slice(0, 60)
          .map((x) => ({
            "@type": "DefinedTerm",
            name: x.term,
            description: x.meaning_hi ? `${x.meaning_en} (${x.meaning_hi})` : x.meaning_en,
            inDefinedTermSet: `https://ssczone.com/vocab/${route.slug}`,
          }))
      : [];

  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
        { "@type": "ListItem", position: 2, name: "Daily Vocabulary", item: "https://ssczone.com/vocab" },
        {
          "@type": "ListItem",
          position: 3,
          name: route.label,
          item: `https://ssczone.com/vocab/${route.slug}`,
        },
      ],
    },
    {
      "@type": "CollectionPage",
      name: route.seoTitle,
      url: `https://ssczone.com/vocab/${route.slug}`,
      inLanguage: "en-IN",
      description: route.seoDescription,
    },
  ];

  if (schemaItems.length > 0) {
    graph.push({
      "@type": "DefinedTermSet",
      name: `${route.label} — SSCZone Vocabulary`,
      url: `https://ssczone.com/vocab/${route.slug}`,
      hasDefinedTerm: schemaItems,
    });
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <VocabClient
        key={route.slug}
        items={selected.items}
        config={config}
        dailyQuizItems={activeQuiz}
        dailyQuizSets={activeQuizSets}
        rotationMeta={{
          dateKey: selected.dateKey,
          isRotated: selected.isRotated,
          totalMaster: selected.totalMaster,
          countsByType: selected.countsByType,
        }}
        initialView={route.view}
        initialListFilter={
          route.listKind && route.listValue
            ? { kind: route.listKind, value: route.listValue, title: route.label }
            : undefined
        }
        initialRouteSlug={route.slug}
        initialFullLoaded={route.loadFull}
      />
    </>
  );
}
