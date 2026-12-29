import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import {
  getVocabConfigAsync,
  getVocabItemsAsync,
  getVocabDailyQuizAsync,
  getVocabDailyQuizSetsAsync,
  selectDailyRotatedItems,
} from "@/lib/vocab-store";
import VocabClient from "./VocabClient";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/vocab", {
    title: "Daily SSC Vocabulary — Words, Idioms, OWS, Flashcards & Quiz",
    description:
      "Master SSC CGL, CHSL, CPO, MTS & Steno vocabulary with Hindi meanings, memory tricks, 397+ One-Word Substitutions, idioms, 3D flashcards, and +2/-0.5 daily quiz.",
    keywords: [
      "Daily SSC Vocabulary",
      "SSC CGL Vocabulary with Hindi Meaning",
      "One Word Substitution SSC",
      "SSC Idioms and Phrases",
      "SSC Synonyms and Antonyms",
      "SSC Vocabulary Flashcards",
      "SSC Vocab Quiz",
    ],
  });
}

export default async function VocabPage() {
  const [config, all, allQuiz, allQuizSets] = await Promise.all([
    getVocabConfigAsync(),
    getVocabItemsAsync(),
    getVocabDailyQuizAsync(),
    getVocabDailyQuizSetsAsync(),
  ]);
  const rotated = selectDailyRotatedItems(all, config, { mode: "auto" });
  const activeQuiz = allQuiz.filter((x) => x && x.active !== false);
  const activeQuizSets = allQuizSets
    .map((s) => ({ ...s, questions: s.questions.filter((x) => x && x.active !== false) }))
    .filter((s) => s.questions.length > 0);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "Daily Vocabulary", item: "https://ssczone.com/vocab" },
        ],
      },
      {
        "@type": "CollectionPage",
        name: "Daily SSC Vocabulary Studio",
        url: "https://ssczone.com/vocab",
        inLanguage: "en-IN",
        description:
          "Bilingual SSC vocabulary hub covering words, idioms & phrases, one-word substitutions, synonyms & antonyms, 3D flip flashcards, and SSC-pattern daily quiz.",
        hasPart: [
          { "@type": "WebPage", name: "Today's Words", url: "https://ssczone.com/vocab/words" },
          { "@type": "WebPage", name: "Idioms & Phrases", url: "https://ssczone.com/vocab/idioms" },
          { "@type": "WebPage", name: "One-Word Substitution", url: "https://ssczone.com/vocab/one-word-substitution" },
          { "@type": "WebPage", name: "Synonyms & Antonyms", url: "https://ssczone.com/vocab/synonyms-antonyms" },
          { "@type": "WebPage", name: "Vocabulary Flashcards", url: "https://ssczone.com/vocab/flashcards" },
          { "@type": "WebPage", name: "Vocabulary Quiz", url: "https://ssczone.com/vocab/quiz" },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Does SSCZone update Daily Vocabulary every day?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes, the Daily Vocabulary hub rotates fresh exam-focused items daily in IST, while dedicated chapter URLs like One-Word Substitution show the full searchable master list.",
            },
          },
          {
            "@type": "Question",
            name: "Can I study One-Word Substitution and Idioms with Hindi meanings?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes, every vocabulary item includes clear English definitions, Hindi meanings, pronunciation hints, usage examples, and memory tricks.",
            },
          },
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
      <VocabClient
        items={rotated.items}
        config={config}
        dailyQuizItems={activeQuiz}
        dailyQuizSets={activeQuizSets}
        rotationMeta={{
          dateKey: rotated.dateKey,
          isRotated: rotated.isRotated,
          totalMaster: rotated.totalMaster,
          countsByType: rotated.countsByType,
        }}
      />
    </>
  );
}
