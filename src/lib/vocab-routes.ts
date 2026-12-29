import type { VocabConfig, VocabExploreTab, VocabType } from "./vocab-store";

export type VocabViewMode = "hub" | "list" | "flashcard" | "quiz";

export interface VocabRouteMeta {
  slug: string;
  view: VocabViewMode;
  listKind?: "type" | "custom" | "saved" | "review";
  listValue?: string;
  label: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  loadFull: boolean;
  indexable: boolean;
}

export const STATIC_VOCAB_ROUTES: VocabRouteMeta[] = [
  {
    slug: "words",
    view: "list",
    listKind: "type",
    listValue: "word",
    label: "Today's Words",
    seoTitle: "SSC Daily Vocabulary Words with Hindi Meaning & Tricks",
    seoDescription:
      "Master high-frequency SSC CGL, CHSL, CPO & MTS vocabulary words with Hindi meanings, pronunciation, synonyms, antonyms, examples, and memory tricks.",
    keywords: [
      "SSC Daily Vocabulary Words",
      "SSC CGL Vocabulary with Hindi Meaning",
      "English Words with Tricks for SSC",
      "High Frequency SSC Words",
    ],
    loadFull: true,
    indexable: true,
  },
  {
    slug: "idioms",
    view: "list",
    listKind: "type",
    listValue: "idiom",
    label: "Idioms & Phrases",
    seoTitle: "SSC Idioms & Phrases List with Hindi Meaning & Examples",
    seoDescription:
      "Most repeated SSC CGL, CHSL, CPO & Steno idioms and phrases with clear Hindi meanings, usage examples, and exam memory tricks.",
    keywords: [
      "SSC Idioms and Phrases",
      "SSC CGL Idioms with Hindi Meaning",
      "Most Repeated Idioms SSC",
      "English Idioms and Phrases List",
    ],
    loadFull: true,
    indexable: true,
  },
  {
    slug: "one-word-substitution",
    view: "list",
    listKind: "type",
    listValue: "ows",
    label: "One-Word Substitution",
    seoTitle: "SSC One-Word Substitution (OWS) Complete List with Hindi Meaning",
    seoDescription:
      "Complete exam-repeated One-Word Substitution (OWS) collection for SSC CGL, CHSL, CPO, MTS & Steno with Hindi meanings, pronunciation, and memory tricks.",
    keywords: [
      "SSC One Word Substitution",
      "OWS List for SSC CGL",
      "One Word Substitution with Hindi Meaning",
      "Most Repeated OWS SSC PYQ",
    ],
    loadFull: true,
    indexable: true,
  },
  {
    slug: "synonyms-antonyms",
    view: "list",
    listKind: "type",
    listValue: "syn_ant",
    label: "Synonyms & Antonyms",
    seoTitle: "SSC Synonyms & Antonyms List with Hindi Meaning & Tricks",
    seoDescription:
      "High-yield SSC CGL, CHSL & CPO synonyms and antonyms pairs with Hindi meanings, exam usage, and quick revision tricks.",
    keywords: [
      "SSC Synonyms and Antonyms",
      "SSC CGL Synonyms List Hindi",
      "Most Repeated Antonyms SSC",
      "English Word Pairs for SSC",
    ],
    loadFull: true,
    indexable: true,
  },
  {
    slug: "flashcards",
    view: "flashcard",
    label: "Flashcards",
    seoTitle: "SSC Vocabulary 3D Flashcards — Active Recall Deck",
    seoDescription:
      "Revise SSC vocabulary words, idioms, one-word substitutions, and synonyms/antonyms faster using flip flashcards with Know/Hard/Again recall tracking.",
    keywords: [
      "SSC Vocabulary Flashcards",
      "English Flashcards for SSC CGL",
      "One Word Substitution Flashcards",
      "Active Recall Vocab Deck",
    ],
    loadFull: true,
    indexable: true,
  },
  {
    slug: "quiz",
    view: "quiz",
    label: "Vocab Quiz",
    seoTitle: "SSC Vocabulary Quiz (+2 / -0.5 Pattern) — Daily Practice",
    seoDescription:
      "Attempt SSC-pattern (+2 / -0.5) daily vocabulary MCQs covering synonyms, antonyms, idioms, and one-word substitutions with instant explanations.",
    keywords: [
      "SSC Vocabulary Quiz",
      "Daily English Vocab Quiz SSC",
      "Synonym Antonym MCQ Test",
      "One Word Substitution Quiz",
    ],
    loadFull: false,
    indexable: true,
  },
  {
    slug: "saved",
    view: "list",
    listKind: "saved",
    listValue: "saved",
    label: "Saved Vocabulary",
    seoTitle: "Saved Vocabulary & Revision Bookmarks",
    seoDescription:
      "Your personal bookmarked SSC vocabulary words, idioms, one-word substitutions, and quiz questions saved for quick revision.",
    keywords: ["Saved SSC Vocabulary", "Bookmarked Words"],
    loadFull: true,
    indexable: false,
  },
];

const STATIC_BY_SLUG = new Map(STATIC_VOCAB_ROUTES.map((r) => [r.slug, r]));

export function getSlugForVocabAction(
  action: VocabExploreTab["action"],
  categoryKey?: string
): string {
  switch (action) {
    case "word":
      return "words";
    case "idiom":
      return "idioms";
    case "ows":
      return "one-word-substitution";
    case "syn_ant":
      return "synonyms-antonyms";
    case "flashcards":
      return "flashcards";
    case "quiz":
      return "quiz";
    case "custom": {
      const clean = String(categoryKey || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      return clean || "words";
    }
    default:
      return "words";
  }
}

export function getVocabTabHref(
  tab: Pick<VocabExploreTab, "action" | "categoryKey">,
  embed = false
): string {
  const slug = getSlugForVocabAction(tab.action, tab.categoryKey);
  return embed ? `/vocab/${slug}?embed=app` : `/vocab/${slug}`;
}

export function resolveVocabRoute(
  rawSlug: string,
  config?: VocabConfig
): VocabRouteMeta | null {
  const slug = String(rawSlug || "").trim().toLowerCase();
  const direct = STATIC_BY_SLUG.get(slug);
  if (direct) return direct;

  // Allow admin-configured custom category tabs under /vocab/<category-slug>
  const matchedCustom = (config?.exploreTabs || []).find(
    (t) =>
      t.action === "custom" &&
      Boolean(t.categoryKey) &&
      getSlugForVocabAction("custom", t.categoryKey) === slug
  );
  if (matchedCustom && matchedCustom.categoryKey) {
    return {
      slug,
      view: "list",
      listKind: "custom",
      listValue: matchedCustom.categoryKey,
      label: matchedCustom.title,
      seoTitle: `${matchedCustom.title} — SSC Vocabulary Collection`,
      seoDescription:
        matchedCustom.subtitle ||
        `Practice ${matchedCustom.title} for SSC CGL, CHSL, CPO & MTS with Hindi meanings and memory tricks.`,
      keywords: [
        matchedCustom.title,
        `SSC ${matchedCustom.title}`,
        "SSC Vocabulary",
      ],
      loadFull: true,
      indexable: true,
    };
  }

  return null;
}

export function getVocabTypeLabel(t: VocabType): string {
  if (t === "word") return "Words";
  if (t === "idiom") return "Idioms & Phrases";
  if (t === "ows") return "One-Word Substitution";
  return "Synonyms & Antonyms";
}
