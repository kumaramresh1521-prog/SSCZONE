import { getSiteSettingAsync, saveSiteSettingAsync } from "./site-settings";

export const VOCAB_ITEMS_KEY = "vocab_capsules";
export const VOCAB_CONFIG_KEY = "vocab_config";

export type VocabType = "word" | "idiom" | "ows" | "syn_ant";

export type VocabTabAction =
  | "word"
  | "idiom"
  | "ows"
  | "syn_ant"
  | "flashcards"
  | "quiz"
  | "custom";

export type VocabTabIcon =
  | "book"
  | "message"
  | "sparkles"
  | "repeat"
  | "layers"
  | "quiz"
  | "star"
  | "zap"
  | "bookmark"
  | "target";

export interface VocabExploreTab {
  id: string;
  title: string;
  subtitle: string;
  action: VocabTabAction;
  accentColor: string;
  icon: VocabTabIcon;
  categoryKey?: string;
  enabled: boolean;
  order: number;
}

export interface VocabFlashcardConfig {
  enabled: boolean;
  defaultDeck: "all" | VocabType | "saved";
  showHindiHint: boolean;
  showImage: boolean;
  showTrickOnBack: boolean;
  allowShuffle: boolean;
  cardLimit: number; // 0 = all
}

export interface VocabPracticeSectionConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  subjectKey: string;
  ctaLabel: string;
}

export type VocabRotationMode = "daily_random" | "newest" | "full";

export interface VocabRotationConfig {
  mode: VocabRotationMode;
  dailyLimits: {
    word: number; // 0 = show all
    idiom: number;
    ows: number;
    syn_ant: number;
  };
}

export interface VocabItem {
  id: string;
  date?: string; // YYYY-MM-DD (IST)
  type: VocabType;
  category?: string; // Optional custom tag matching VocabExploreTab.categoryKey
  pos?: string; // noun, verb, adj, adv, idiom, phrase, ows
  term: string;
  pronunciation_hi?: string; // e.g. "(गैलंट्री)"
  ipa?: string; // e.g. "/ˈɡæləntri/"
  image_url?: string; // Optional illustration URL (R2/CDN)
  meaning_en: string;
  meaning_hi: string;
  synonyms?: string[]; // Clean array for green pills
  antonyms?: string[]; // Clean array for rose pills
  trick?: string; // Short mnemonic / memory trick
  example?: string;
  example_hi?: string;
  extra?: string; // Legacy combined Synonyms / Antonyms / Related words
  exam_tag?: string; // e.g. "SSC CGL / CHSL"
  is_pinned?: boolean;
  active?: boolean;
  updated_at?: string;
}

export interface VocabConfig {
  enabled: boolean;
  renderMode: "native" | "webview";
  headerTitle: string;
  subtitle: string;
  showHindi: boolean;
  showExamples: boolean;
  showDateStrip: boolean;
  showTricks: boolean;
  showQuizButton: boolean;
  adEnabled: boolean; // Native AdMob ONLY (NEVER in WebView!)
  adBannerEnabled: boolean;
  adQuizResultEnabled: boolean;
  adFlashcardEvery: number; // 0 = off, else 5..25
  adEvery: number; // Inline native ad every N cards in scrollable feeds
  exploreTabs: VocabExploreTab[];
  flashcards: VocabFlashcardConfig;
  practiceSection: VocabPracticeSectionConfig;
  rotation: VocabRotationConfig;
  updatedAt?: string;
}

export const DEFAULT_EXPLORE_TABS: VocabExploreTab[] = [
  {
    id: "tab_words",
    title: "Today's Words",
    subtitle: "Visual cards with Hindi",
    action: "word",
    accentColor: "#4F46E5",
    icon: "book",
    enabled: true,
    order: 0,
  },
  {
    id: "tab_idioms",
    title: "Idioms & Phrases",
    subtitle: "High-yield SSC idioms",
    action: "idiom",
    accentColor: "#D97706",
    icon: "message",
    enabled: true,
    order: 1,
  },
  {
    id: "tab_ows",
    title: "One-Word Sub.",
    subtitle: "Exam repeated terms",
    action: "ows",
    accentColor: "#0284C7",
    icon: "sparkles",
    enabled: true,
    order: 2,
  },
  {
    id: "tab_syn_ant",
    title: "Syn & Antonyms",
    subtitle: "Word pairs & tricks",
    action: "syn_ant",
    accentColor: "#059669",
    icon: "repeat",
    enabled: true,
    order: 3,
  },
  {
    id: "tab_flashcards",
    title: "Flashcards",
    subtitle: "3D flip & recall deck",
    action: "flashcards",
    accentColor: "#7C3AED",
    icon: "layers",
    enabled: true,
    order: 4,
  },
  {
    id: "tab_quiz",
    title: "Vocab Quiz",
    subtitle: "SSC pattern +2 / -0.5",
    action: "quiz",
    accentColor: "#E11D48",
    icon: "quiz",
    enabled: true,
    order: 5,
  },
];

export const DEFAULT_FLASHCARD_CONFIG: VocabFlashcardConfig = {
  enabled: true,
  defaultDeck: "all",
  showHindiHint: false,
  showImage: true,
  showTrickOnBack: true,
  allowShuffle: true,
  cardLimit: 0,
};

export const DEFAULT_PRACTICE_SECTION: VocabPracticeSectionConfig = {
  enabled: true,
  title: "Practice Questions",
  subtitle: "Solve topic-wise SSC English MCQs from Question Bank",
  subjectKey: "english",
  ctaLabel: "Open Topic Bank",
};

export const DEFAULT_VOCAB_ROTATION: VocabRotationConfig = {
  mode: "daily_random",
  dailyLimits: {
    word: 10,
    idiom: 15,
    ows: 15,
    syn_ant: 15,
  },
};

export const DEFAULT_VOCAB_CONFIG: VocabConfig = {
  enabled: true,
  renderMode: "native",
  headerTitle: "Daily Vocabulary",
  subtitle: "Words, Idioms, OWS & Flashcards",
  showHindi: true,
  showExamples: true,
  showDateStrip: false,
  showTricks: true,
  showQuizButton: true,
  adEnabled: false, // Safe OFF default until AdMob status is Ready
  adBannerEnabled: false,
  adQuizResultEnabled: true,
  adFlashcardEvery: 0,
  adEvery: 6,
  exploreTabs: DEFAULT_EXPLORE_TABS,
  flashcards: DEFAULT_FLASHCARD_CONFIG,
  practiceSection: DEFAULT_PRACTICE_SECTION,
  rotation: DEFAULT_VOCAB_ROTATION,
};

function istDayOffset(offset: number): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000 + offset * 86400 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function getSeedVocabItems(): VocabItem[] {
  const today = istDayOffset(0);
  const yesterday = istDayOffset(-1);
  return [
    {
      id: "v_1",
      date: today,
      type: "idiom",
      pos: "Idiom",
      term: "Once in a blue moon",
      meaning_en: "Very rarely; almost never.",
      meaning_hi: "बहुत कभी-कभार / ईद का चाँद होना।",
      trick: "Blue moon appears only once in 2–3 years → super rare event.",
      example: "He visits his hometown once in a blue moon.",
      active: true,
      is_pinned: true,
    },
    {
      id: "v_2",
      date: today,
      type: "idiom",
      pos: "Idiom",
      term: "Break the ice",
      meaning_en: "Initiate conversation in a tense or awkward setting.",
      meaning_hi: "चुप्पी तोड़ना / बातचीत शुरू करना।",
      trick: "Breaking frozen silence at the start of a meeting.",
      example: "A warm joke helped break the ice in the interview room.",
      active: true,
    },
    {
      id: "v_3",
      date: today,
      type: "ows",
      pos: "Noun",
      term: "Philanthropist",
      meaning_en: "A person who loves humanity and helps others generously.",
      meaning_hi: "परोपकारी / मानव-प्रेमी।",
      trick: "Phil (love) + Anthrop (mankind) + ist (person).",
      extra: "Antonym: Misanthrope (मानव-द्वेषी)",
      active: true,
    },
    {
      id: "v_4",
      date: today,
      type: "syn_ant",
      pos: "Adj",
      term: "Ephemeral",
      meaning_en: "Lasting for a very short time.",
      meaning_hi: "क्षणभंगुर / अल्पकालिक।",
      trick: "Sound hint: 'Ek pal' / 'E-phemeral' = fades quickly.",
      extra: "Syn: Transient, Fleeting · Ant: Permanent, Eternal",
      active: true,
    },
    {
      id: "v_5",
      date: yesterday,
      type: "idiom",
      pos: "Idiom",
      term: "Burn the midnight oil",
      meaning_en: "Study or work late into the night.",
      meaning_hi: "देर रात तक मेहनत / पढ़ाई करना।",
      trick: "Old oil lamps kept burning late at night while studying.",
      example: "Aspirants burn the midnight oil before SSC CGL.",
      active: true,
    },
    {
      id: "v_6",
      date: yesterday,
      type: "ows",
      pos: "Adj",
      term: "Omnipresent",
      meaning_en: "Present everywhere at the same time.",
      meaning_hi: "सर्वव्यापी।",
      trick: "Omni (all) + Present = present everywhere.",
      extra: "Related: Omniscient (सर्वज्ञ), Omnipotent (सर्वशक्तिमान)",
      active: true,
    },
    {
      id: "v_7",
      date: yesterday,
      type: "ows",
      pos: "Adj / Noun",
      term: "Stoic",
      meaning_en: "One who endures pain or hardship without showing feelings.",
      meaning_hi: "तटस्थ / सुख-दुःख में समान रहने वाला।",
      trick: "Stands strong like a 'stone' through highs and lows.",
      extra: "Syn: Unflappable, Indifferent · Ant: Emotional",
      active: true,
    },
    {
      id: "v_8",
      date: yesterday,
      type: "syn_ant",
      pos: "Adj",
      term: "Pragmatic",
      meaning_en: "Practical and sensible rather than idealistic.",
      meaning_hi: "व्यावहारिक।",
      trick: "Pragmatic = Practical (both start with 'Pra').",
      extra: "Syn: Practical, Realistic · Ant: Idealistic, Impractical",
      active: true,
    },
  ];
}

export async function getVocabConfigAsync(): Promise<VocabConfig> {
  const saved = await getSiteSettingAsync<Partial<VocabConfig> | null>(VOCAB_CONFIG_KEY, null);
  if (!saved || typeof saved !== "object") return DEFAULT_VOCAB_CONFIG;
  const exploreTabs =
    Array.isArray(saved.exploreTabs) && saved.exploreTabs.length > 0
      ? saved.exploreTabs
          .slice(0, 6)
          .map((t, idx) => ({
            ...DEFAULT_EXPLORE_TABS[idx % DEFAULT_EXPLORE_TABS.length],
            ...t,
            order: typeof t?.order === "number" ? t.order : idx,
          }))
          .sort((a, b) => a.order - b.order)
      : DEFAULT_EXPLORE_TABS;
  return {
    ...DEFAULT_VOCAB_CONFIG,
    ...saved,
    renderMode: saved.renderMode === "webview" ? "webview" : "native",
    showDateStrip: typeof saved.showDateStrip === "boolean" ? saved.showDateStrip : false,
    showTricks: typeof saved.showTricks === "boolean" ? saved.showTricks : true,
    showQuizButton: typeof saved.showQuizButton === "boolean" ? saved.showQuizButton : true,
    adBannerEnabled: typeof saved.adBannerEnabled === "boolean" ? saved.adBannerEnabled : false,
    adQuizResultEnabled: typeof saved.adQuizResultEnabled === "boolean" ? saved.adQuizResultEnabled : true,
    adFlashcardEvery: Math.min(30, Math.max(0, Number(saved.adFlashcardEvery ?? 0))),
    adEvery: Math.min(20, Math.max(4, Number(saved.adEvery ?? DEFAULT_VOCAB_CONFIG.adEvery))),
    exploreTabs,
    flashcards: {
      ...DEFAULT_FLASHCARD_CONFIG,
      ...(saved.flashcards && typeof saved.flashcards === "object" ? saved.flashcards : {}),
      cardLimit: Math.min(200, Math.max(0, Number(saved.flashcards?.cardLimit ?? 0))),
    },
    practiceSection: {
      ...DEFAULT_PRACTICE_SECTION,
      ...(saved.practiceSection && typeof saved.practiceSection === "object"
        ? saved.practiceSection
        : {}),
    },
    rotation: {
      mode:
        saved.rotation?.mode === "newest" || saved.rotation?.mode === "full"
          ? saved.rotation.mode
          : "daily_random",
      dailyLimits: {
        word: Math.min(200, Math.max(0, Number(saved.rotation?.dailyLimits?.word ?? DEFAULT_VOCAB_ROTATION.dailyLimits.word))),
        idiom: Math.min(200, Math.max(0, Number(saved.rotation?.dailyLimits?.idiom ?? DEFAULT_VOCAB_ROTATION.dailyLimits.idiom))),
        ows: Math.min(200, Math.max(0, Number(saved.rotation?.dailyLimits?.ows ?? DEFAULT_VOCAB_ROTATION.dailyLimits.ows))),
        syn_ant: Math.min(200, Math.max(0, Number(saved.rotation?.dailyLimits?.syn_ant ?? DEFAULT_VOCAB_ROTATION.dailyLimits.syn_ant))),
      },
    },
  };
}

export function getIstDateKey(now = Date.now()): string {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const out = [...arr];
  const rand = mulberry32(hashSeed(seedStr));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function selectDailyRotatedItems(
  allItems: VocabItem[],
  config: VocabConfig,
  opts?: {
    dateKey?: string;
    typeFilter?: string;
    q?: string;
    mode?: "auto" | "full";
    offset?: number;
    limit?: number;
  }
): {
  items: VocabItem[];
  totalMaster: number;
  matchedTotal: number;
  countsByType: Record<VocabType, number>;
  isRotated: boolean;
  dateKey: string;
} {
  const dateKey = opts?.dateKey || getIstDateKey();
  const activeAll = allItems.filter((x) => x && x.active !== false);
  const countsByType: Record<VocabType, number> = { word: 0, idiom: 0, ows: 0, syn_ant: 0 };
  for (const it of activeAll) {
    if (it.type in countsByType) countsByType[it.type]++;
  }

  const typeFilter = (opts?.typeFilter || "").trim().toLowerCase();
  const q = (opts?.q || "").trim().toLowerCase();
  const effectiveMode: VocabRotationMode =
    opts?.mode === "full" || q ? "full" : config.rotation?.mode || "daily_random";

  let working = activeAll;
  if (typeFilter && typeFilter !== "all") {
    working = working.filter((x) => x.type === typeFilter);
  }
  if (q) {
    working = working.filter((it) => {
      const hay = `${it.term} ${it.pronunciation_hi || ""} ${it.meaning_en} ${it.meaning_hi} ${(it.synonyms || []).join(" ")} ${(it.antonyms || []).join(" ")} ${it.extra || ""} ${it.trick || ""} ${it.category || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  let selected: VocabItem[] = [];
  let isRotated = false;

  if (effectiveMode === "full") {
    const pinned = working.filter((x) => x.is_pinned);
    const rest = working.filter((x) => !x.is_pinned);
    selected = [...pinned, ...rest];
  } else {
    const limits = config.rotation?.dailyLimits || DEFAULT_VOCAB_ROTATION.dailyLimits;
    const types: VocabType[] =
      typeFilter && typeFilter !== "all"
        ? [typeFilter as VocabType]
        : ["word", "idiom", "ows", "syn_ant"];

    for (const t of types) {
      const bucket = working.filter((x) => x.type === t);
      const pinned = bucket.filter((x) => x.is_pinned);
      const rest = bucket.filter((x) => !x.is_pinned);
      const orderedRest =
        effectiveMode === "daily_random"
          ? seededShuffle(rest, `${dateKey}_${t}`)
          : rest.sort((a, b) => (b.date || b.updated_at || "").localeCompare(a.date || a.updated_at || ""));
      const lim = Math.max(0, Number(limits[t] ?? 0));
      const merged = [...pinned, ...orderedRest];
      selected.push(...(lim > 0 ? merged.slice(0, lim) : merged));
      if (effectiveMode === "daily_random" && orderedRest.length > 1) {
        isRotated = true;
      }
    }
  }

  const matchedTotal = selected.length;
  const offset = Math.max(0, Number(opts?.offset || 0));
  const limit = Number(opts?.limit || 0);
  if (offset > 0 || limit > 0) {
    selected = limit > 0 ? selected.slice(offset, offset + limit) : selected.slice(offset);
  }

  return {
    items: selected,
    totalMaster: activeAll.length,
    matchedTotal,
    countsByType,
    isRotated,
    dateKey,
  };
}

export async function saveVocabConfigAsync(config: VocabConfig): Promise<boolean> {
  return saveSiteSettingAsync(VOCAB_CONFIG_KEY, {
    ...config,
    updatedAt: new Date().toISOString(),
  });
}

export async function getVocabItemsAsync(): Promise<VocabItem[]> {
  const saved = await getSiteSettingAsync<VocabItem[] | null>(VOCAB_ITEMS_KEY, null);
  return Array.isArray(saved) ? saved : [];
}

export async function saveVocabItemsAsync(items: VocabItem[]): Promise<boolean> {
  return saveSiteSettingAsync(VOCAB_ITEMS_KEY, items);
}
