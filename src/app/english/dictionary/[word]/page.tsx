import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EnglishDictionaryWordClient from "@/components/EnglishDictionaryWordClient";
import { enrichVocabWord } from "@/lib/english-studio-data";
import { fetchDictionaryWordFromCF } from "@/lib/english-cf-client";
import { buildPageMetadata } from "@/lib/seo-store";

export const revalidate = 3600; // 1-hour ISR; backed by Cloudflare D1 + edge cache

export async function generateMetadata({
  params,
}: {
  params: Promise<{ word: string }>;
}): Promise<Metadata> {
  const { word: slugParam } = await params;
  const detail = await fetchDictionaryWordFromCF(slugParam);
  if (!detail?.word) {
    return {
      title: "Word Not Found — SSCZone English Dictionary",
      robots: { index: false, follow: true },
    };
  }
  const enriched = enrichVocabWord(detail.word);
  // Only pass explicit imageUrl if custom/R2 image exists; otherwise opengraph-image.tsx handles it dynamically!
  const metadata = await buildPageMetadata(`/english/dictionary/${enriched.slug}`, {
    title: `${enriched.word} Meaning in Hindi (${enriched.pronunciationHi}) — Synonyms & Trick`,
    description: `${enriched.word} (${enriched.pos}): ${enriched.hindiMeaning}. ${enriched.definition} Synonyms: ${enriched.synonyms.slice(0, 3).join(", ")}. Bilingual examples & SSC trick.`,
    imageUrl: enriched.imageUrl || undefined,
    keywords: [
      `${enriched.word} meaning in hindi`,
      `${enriched.word} synonyms antonyms`,
      `${enriched.word} sentence example`,
      `${enriched.word} ssc english`,
    ],
  });
  if (!enriched.imageUrl) {
    // Allow Next.js file-based opengraph-image.tsx to serve the auto-generated 1200x630 vocab card
    delete metadata.openGraph?.images;
    delete metadata.twitter?.images;
  }
  return metadata;
}

export default async function DictionaryWordPage({
  params,
}: {
  params: Promise<{ word: string }>;
}) {
  const { word: slugParam } = await params;
  const detail = await fetchDictionaryWordFromCF(slugParam);
  if (!detail?.word) return notFound();

  const enriched = enrichVocabWord(detail.word);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "DefinedTerm",
        name: enriched.word,
        description: `${enriched.definition} Hindi meaning: ${enriched.hindiMeaning}.`,
        url: `https://ssczone.com/english/dictionary/${enriched.slug}`,
        inDefinedTermSet: {
          "@type": "DefinedTermSet",
          name: "SSCZone English–Hindi Exam Dictionary",
          url: "https://ssczone.com/english/dictionary",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "English Studio", item: "https://ssczone.com/english" },
          { "@type": "ListItem", position: 3, name: "Dictionary", item: "https://ssczone.com/english/dictionary" },
          { "@type": "ListItem", position: 4, name: enriched.word, item: `https://ssczone.com/english/dictionary/${enriched.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <EnglishDictionaryWordClient
        word={enriched}
        prevWord={detail.prevWord}
        nextWord={detail.nextWord}
        relatedWords={detail.related}
        linkedSlugs={detail.linkedSlugs}
      />
    </>
  );
}
