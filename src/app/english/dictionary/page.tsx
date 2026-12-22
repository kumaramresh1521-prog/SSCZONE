import type { Metadata } from "next";
import EnglishDictionaryHubClient from "@/components/EnglishDictionaryHubClient";
import { fetchDictionaryWordsFromCF } from "@/lib/english-cf-client";
import { buildPageMetadata } from "@/lib/seo-store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/english/dictionary", {
    title: "English–Hindi Exam Dictionary (A–Z) — SSC, Bank & Editorial Vocab",
    description:
      "Browse SSCZone's free A–Z English–Hindi dictionary with Devanagari pronunciation, Hinglish tricks, synonyms, antonyms, bilingual sentences & PYQ links.",
    keywords: [
      "English to Hindi Dictionary SSC",
      "A to Z Vocabulary List with Hindi Meaning",
      "SSC CGL Vocabulary Dictionary",
      "Editorial Words with Hindi Meaning",
      "Synonyms Antonyms Dictionary SSC",
    ],
  });
}

export default async function EnglishDictionaryHubPage({
  searchParams,
}: {
  searchParams: Promise<{ letter?: string; category?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const letter = (sp.letter || "ALL").toUpperCase();
  const category = (sp.category || "all").toLowerCase();
  const q = (sp.q || "").trim();
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const data = await fetchDictionaryWordsFromCF({
    letter: letter === "ALL" ? "" : letter,
    category: category === "all" ? "" : category,
    q,
    page,
    limit: 48,
    includeDrafts: false,
  });

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "SSCZone English–Hindi A–Z Exam Dictionary",
        url: "https://ssczone.com/english/dictionary",
        description:
          "Alphabetical exam-focused English–Hindi dictionary powered by Cloudflare D1 with meanings, pronunciation, memory tricks, synonyms, antonyms, and bilingual sentences.",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "English Studio", item: "https://ssczone.com/english" },
          { "@type": "ListItem", position: 3, name: "A–Z Dictionary", item: "https://ssczone.com/english/dictionary" },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <EnglishDictionaryHubClient
        initialItems={data.items}
        initialTotal={data.total}
        initialPage={data.page}
        initialTotalPages={data.totalPages}
        initialLetter={letter}
        initialCategory={category}
        initialQuery={q}
        initialLetterCounts={data.letterCounts}
      />
    </>
  );
}
