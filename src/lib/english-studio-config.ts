import { ENGLISH_STUDIO_FAQS } from "@/lib/english-studio-data";

export type EnglishHeroTheme = "royal-indigo" | "midnight-navy" | "emerald-teal" | "crimson-slate";
export type EnglishQuizSourceMode = "mix" | "cf_only" | "supabase_only";
export type EnglishListType = "idioms" | "ows" | "phrasal" | "pairs" | "rules";

export interface EnglishStudioFaqItem {
  q: string;
  a: string;
}

export interface EnglishStudioUiConfig {
  hero: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    searchPlaceholder: string;
    trendingChips: string[];
    theme: EnglishHeroTheme;
    featuredWordSlug: string; // Optional slug override for Word of the Day card
  };
  announcement: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkHref: string;
  };
  sections: {
    todayWords: boolean;
    bento: boolean;
    examCards: boolean;
    editorialRc: boolean;
    liveQuiz: boolean;
    referenceLists: boolean;
    freeWordLists: boolean;
    mostSearched: boolean;
    habitTimeline: boolean;
    topicBanks: boolean;
    grammarGuides: boolean;
    faqs: boolean;
    bottomCta: boolean;
  };
  headings: {
    todayWordsTitle: string;
    todayWordsSubtitle: string;
    editorialTitle: string;
    editorialSubtitle: string;
    quizTitle: string;
    quizSubtitle: string;
    listsTitle: string;
    topicBanksTitle: string;
    guidesTitle: string;
    faqTitle: string;
  };
  quizSourceMode: EnglishQuizSourceMode;
  faqs: EnglishStudioFaqItem[];
  bottomCta: {
    title: string;
    subtitle: string;
    buttonLabel: string;
    buttonHref: string;
  };
  updatedAt?: string;
}

export const HERO_THEME_CLASSES: Record<EnglishHeroTheme, string> = {
  "royal-indigo": "from-[#2B1674] via-[#3E27B7] to-[#4F46E5]",
  "midnight-navy": "from-[#0B1224] via-[#172554] to-[#312E81]",
  "emerald-teal": "from-[#064E3B] via-[#0F766E] to-[#0284C7]",
  "crimson-slate": "from-[#1E293B] via-[#4C1D95] to-[#BE123C]",
};

export const DEFAULT_ENGLISH_UI_CONFIG: EnglishStudioUiConfig = {
  hero: {
    badge: "SSCZone English Studio · Free Daily English Habit",
    titlePrefix: "Daily Vocabulary, Editorial & RC with",
    titleHighlight: "Hindi Meaning",
    subtitle:
      "One dedicated English-only hub for SSC CGL, CHSL, CPO, MTS, Bank & UPSC aspirants — daily words with audio & Hinglish tricks, tap-any-word editorial passages, live PYQ quizzes, idioms, OWS & grammar rules.",
    searchPlaceholder: "Search any word, idiom, OWS, pair or grammar rule...",
    trendingChips: ["Abate", "Ubiquitous", "Break the ice", "Altruist", "Scarcely", "Affect"],
    theme: "royal-indigo",
    featuredWordSlug: "",
  },
  announcement: {
    enabled: false,
    text: "Daily SSC CGL 2026 vocabulary & reading comprehension batch is now live!",
    linkLabel: "Browse A–Z Dictionary",
    linkHref: "/english/dictionary",
  },
  sections: {
    todayWords: true,
    bento: true,
    examCards: true,
    editorialRc: true,
    liveQuiz: true,
    referenceLists: true,
    freeWordLists: true,
    mostSearched: true,
    habitTimeline: true,
    topicBanks: true,
    grammarGuides: true,
    faqs: true,
    bottomCta: true,
  },
  headings: {
    todayWordsTitle: "Today's Exam Vocabulary",
    todayWordsSubtitle: "Learn high-frequency words with audio pronunciation, Hindi meaning & memory tricks.",
    editorialTitle: "Tap-Any-Word Editorial & RC Studio",
    editorialSubtitle: "Click highlighted words for instant Hindi meaning, synonyms, antonyms & Hinglish trick.",
    quizTitle: "Live 5-Question English Quiz",
    quizSubtitle: "Test your daily retention with mixed exam-level MCQs and instant explanations.",
    listsTitle: "Complete Reference Lists",
    topicBanksTitle: "Practice Full English Topic Banks",
    guidesTitle: "Master Grammar & English Study Guides",
    faqTitle: "Frequently Asked Questions",
  },
  quizSourceMode: "mix",
  faqs: ENGLISH_STUDIO_FAQS.map((f) => ({ q: f.q, a: f.a })),
  bottomCta: {
    title: "Build a 15-Minute Daily English Habit — Free Forever",
    subtitle: "Explore every A–Z dictionary word, daily editorial passage, and 7,300+ topic MCQs.",
    buttonLabel: "Open A–Z Dictionary",
    buttonHref: "/english/dictionary",
  },
};

export function mergeEnglishUiConfig(
  partial?: Partial<EnglishStudioUiConfig> | null
): EnglishStudioUiConfig {
  if (!partial || typeof partial !== "object") return DEFAULT_ENGLISH_UI_CONFIG;
  return {
    hero: {
      ...DEFAULT_ENGLISH_UI_CONFIG.hero,
      ...(partial.hero || {}),
      trendingChips:
        Array.isArray(partial.hero?.trendingChips) && partial.hero.trendingChips.length > 0
          ? partial.hero.trendingChips.map((s) => String(s).trim()).filter(Boolean)
          : DEFAULT_ENGLISH_UI_CONFIG.hero.trendingChips,
      theme:
        partial.hero?.theme && partial.hero.theme in HERO_THEME_CLASSES
          ? partial.hero.theme
          : DEFAULT_ENGLISH_UI_CONFIG.hero.theme,
    },
    announcement: {
      ...DEFAULT_ENGLISH_UI_CONFIG.announcement,
      ...(partial.announcement || {}),
    },
    sections: {
      ...DEFAULT_ENGLISH_UI_CONFIG.sections,
      ...(partial.sections || {}),
    },
    headings: {
      ...DEFAULT_ENGLISH_UI_CONFIG.headings,
      ...(partial.headings || {}),
    },
    quizSourceMode:
      partial.quizSourceMode === "cf_only" || partial.quizSourceMode === "supabase_only"
        ? partial.quizSourceMode
        : "mix",
    faqs:
      Array.isArray(partial.faqs) && partial.faqs.length > 0
        ? partial.faqs
            .filter((f) => f && f.q && f.a)
            .map((f) => ({ q: String(f.q).trim(), a: String(f.a).trim() }))
        : DEFAULT_ENGLISH_UI_CONFIG.faqs,
    bottomCta: {
      ...DEFAULT_ENGLISH_UI_CONFIG.bottomCta,
      ...(partial.bottomCta || {}),
    },
    updatedAt: partial.updatedAt,
  };
}
