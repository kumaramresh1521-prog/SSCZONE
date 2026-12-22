import {
  DAILY_EDITORIAL_PASSAGES,
  DAILY_VOCAB_BANK,
  enrichVocabWord,
  getWordSlug,
  type EditorialPassage,
  type LiveEnglishQuestion,
  type VocabWord,
} from "@/lib/english-studio-data";
import {
  DEFAULT_ENGLISH_UI_CONFIG,
  mergeEnglishUiConfig,
  type EnglishListType,
  type EnglishStudioUiConfig,
} from "@/lib/english-studio-config";

export interface CustomEnglishQuestionRecord extends LiveEnglishQuestion {
  id: string;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnglishListItemRecord {
  id: string;
  listType: EnglishListType;
  title: string;
  payload: Record<string, unknown>;
  sortOrder?: number;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type GroupedEnglishLists = Record<EnglishListType, EnglishListItemRecord[]>;

export interface DictionaryWordRecord extends VocabWord {
  slug: string;
  firstLetter?: string;
  category?: string;
  audioUrl?: string;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EditorialPassageRecord extends EditorialPassage {
  isPublished?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CFStudioResponse {
  ok: boolean;
  source: "cloudflare-d1" | "fallback";
  words: DictionaryWordRecord[];
  passages: EditorialPassageRecord[];
  totalWords: number;
  totalPassages: number;
  letterCounts: Record<string, number>;
  config: EnglishStudioUiConfig;
  customQuestions: CustomEnglishQuestionRecord[];
  lists: GroupedEnglishLists;
}

export interface CFWordListResponse {
  ok: boolean;
  source: "cloudflare-d1" | "fallback";
  items: DictionaryWordRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  letterCounts: Record<string, number>;
}

export interface CFWordDetailResponse {
  ok: boolean;
  word: DictionaryWordRecord;
  prevWord: { slug: string; word: string } | null;
  nextWord: { slug: string; word: string } | null;
  related: Array<{ slug: string; word: string; hindiMeaning: string; pos: string }>;
  linkedSlugs: string[];
}

export function getEnglishCFApiUrl(): string {
  return (process.env.ENGLISH_CF_API_URL || "https://english-api.ssczone.com")
    .trim()
    .replace(/\/+$/, "");
}

function getEnglishCFSecret(): string {
  return (process.env.ENGLISH_CF_API_SECRET || "").trim();
}

function buildFallbackStudio(): CFStudioResponse {
  const words = DAILY_VOCAB_BANK.map((w) => ({
    ...enrichVocabWord(w),
    firstLetter: w.word.charAt(0).toUpperCase(),
    category: w.dayGroup === 0 ? "daily" : "editorial",
    isPublished: true,
  }));
  const letterCounts: Record<string, number> = {};
  for (const w of words) {
    const ch = w.word.charAt(0).toUpperCase();
    letterCounts[ch] = (letterCounts[ch] || 0) + 1;
  }
  return {
    ok: true,
    source: "fallback",
    words,
    passages: DAILY_EDITORIAL_PASSAGES.map((p, idx) => ({ ...p, isPublished: true, sortOrder: idx })),
    totalWords: words.length,
    totalPassages: DAILY_EDITORIAL_PASSAGES.length,
    letterCounts,
    config: DEFAULT_ENGLISH_UI_CONFIG,
    customQuestions: [],
    lists: { idioms: [], ows: [], phrasal: [], pairs: [], rules: [] },
  };
}

export async function fetchEnglishStudioFromCF(
  limit = 60,
  nocache = false
): Promise<CFStudioResponse> {
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  try {
    const res = await fetch(`${base}/studio?limit=${limit}${nocache ? "&nocache=1" : ""}`, {
      headers: nocache && secret ? { Authorization: `Bearer ${secret}` } : undefined,
      ...(nocache ? { cache: "no-store" as const } : { next: { revalidate: 120 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF studio HTTP ${res.status}`);
    const data = await res.json();
    if (!data?.ok) throw new Error("Invalid CF studio response");
    return {
      ok: true,
      source: "cloudflare-d1",
      words: Array.isArray(data.words) ? data.words : [],
      passages: Array.isArray(data.passages)
        ? data.passages.map((p: Record<string, unknown>) => ({
            ...p,
            vocabWords: Array.isArray(p.vocabWords) ? p.vocabWords : Array.isArray(p.vocab) ? p.vocab : [],
            sourceLabel: typeof p.sourceLabel === "string" && p.sourceLabel ? p.sourceLabel : "SSCZone Editorial",
            paragraphs: Array.isArray(p.paragraphs) ? p.paragraphs : [],
            questions: Array.isArray(p.questions) ? p.questions : [],
          })) as EditorialPassageRecord[]
        : [],
      totalWords: Number(data.totalWords || 0),
      totalPassages: Number(data.totalPassages || 0),
      letterCounts: data.letterCounts || {},
      config: mergeEnglishUiConfig(data.config),
      customQuestions: Array.isArray(data.customQuestions) ? data.customQuestions : [],
      lists: {
        idioms: Array.isArray(data.lists?.idioms) ? data.lists.idioms : [],
        ows: Array.isArray(data.lists?.ows) ? data.lists.ows : [],
        phrasal: Array.isArray(data.lists?.phrasal) ? data.lists.phrasal : [],
        pairs: Array.isArray(data.lists?.pairs) ? data.lists.pairs : [],
        rules: Array.isArray(data.lists?.rules) ? data.lists.rules : [],
      },
    };
  } catch (err) {
    console.warn("[English CF D1] studio fallback:", err instanceof Error ? err.message : err);
    return buildFallbackStudio();
  }
}

export async function fetchDictionaryWordsFromCF(params: {
  letter?: string;
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
}): Promise<CFWordListResponse> {
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  const qs = new URLSearchParams();
  if (params.letter) qs.set("letter", params.letter);
  if (params.category) qs.set("category", params.category);
  if (params.q) qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.includeDrafts) qs.set("includeDrafts", "1");

  const bypassCache = Boolean(params.includeDrafts || params.q);
  try {
    const res = await fetch(`${base}/words?${qs.toString()}`, {
      headers: params.includeDrafts && secret ? { Authorization: `Bearer ${secret}` } : undefined,
      ...(bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 300 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF words HTTP ${res.status}`);
    const data = await res.json();
    return {
      ok: true,
      source: "cloudflare-d1",
      items: Array.isArray(data.items) ? data.items : [],
      total: Number(data.total || 0),
      page: Number(data.page || 1),
      limit: Number(data.limit || params.limit || 48),
      totalPages: Number(data.totalPages || 1),
      letterCounts: data.letterCounts || {},
    };
  } catch (err) {
    console.warn("[English CF D1] words fallback:", err instanceof Error ? err.message : err);
    const fb = buildFallbackStudio();
    const letter = (params.letter || "").toUpperCase();
    const q = (params.q || "").toLowerCase().trim();
    const filtered = fb.words.filter((w) => {
      if (letter && letter !== "ALL" && w.word.charAt(0).toUpperCase() !== letter) return false;
      if (q && !`${w.word} ${w.hindiMeaning} ${w.definition}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const limit = params.limit || 48;
    const page = params.page || 1;
    return {
      ok: true,
      source: "fallback",
      items: filtered.slice((page - 1) * limit, page * limit),
      total: filtered.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      letterCounts: fb.letterCounts,
    };
  }
}

export async function fetchDictionaryWordFromCF(
  slug: string,
  includeDrafts = false
): Promise<CFWordDetailResponse | null> {
  const cleanSlug = getWordSlug(slug);
  if (!cleanSlug) return null;
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  try {
    const res = await fetch(
      `${base}/words/${encodeURIComponent(cleanSlug)}${includeDrafts ? "?includeDrafts=1" : ""}`,
      {
        headers: includeDrafts && secret ? { Authorization: `Bearer ${secret}` } : undefined,
        ...(includeDrafts ? { cache: "no-store" as const } : { next: { revalidate: 3600 } }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`CF word HTTP ${res.status}`);
    const data = await res.json();
    if (!data?.ok || !data?.word) return null;
    return data as CFWordDetailResponse;
  } catch (err) {
    console.warn("[English CF D1] word fallback:", err instanceof Error ? err.message : err);
    const fb = buildFallbackStudio();
    const idx = fb.words.findIndex((w) => w.slug === cleanSlug);
    if (idx === -1) return null;
    const word = fb.words[idx];
    const slugSet = new Set(fb.words.map((w) => w.slug));
    const linkedSlugs = [...word.synonyms, ...word.antonyms]
      .map(getWordSlug)
      .filter((s) => slugSet.has(s));
    return {
      ok: true,
      word,
      prevWord: idx > 0 ? { slug: fb.words[idx - 1].slug, word: fb.words[idx - 1].word } : null,
      nextWord: idx < fb.words.length - 1 ? { slug: fb.words[idx + 1].slug, word: fb.words[idx + 1].word } : null,
      related: fb.words
        .filter((w) => w.slug !== word.slug)
        .slice(0, 8)
        .map((w) => ({ slug: w.slug, word: w.word, hindiMeaning: w.hindiMeaning, pos: w.pos })),
      linkedSlugs,
    };
  }
}

export async function fetchPassagesFromCF(includeDrafts = false): Promise<EditorialPassageRecord[]> {
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  try {
    const res = await fetch(`${base}/passages${includeDrafts ? "?includeDrafts=1" : ""}`, {
      headers: includeDrafts && secret ? { Authorization: `Bearer ${secret}` } : undefined,
      ...(includeDrafts ? { cache: "no-store" as const } : { next: { revalidate: 300 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF passages HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch (err) {
    console.warn("[English CF D1] passages fallback:", err instanceof Error ? err.message : err);
    return DAILY_EDITORIAL_PASSAGES.map((p, idx) => ({ ...p, isPublished: true, sortOrder: idx }));
  }
}

export async function fetchAllDictionarySlugsFromCF(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  const base = getEnglishCFApiUrl();
  const all: Array<{ slug: string; updatedAt?: string }> = [];
  let offset = 0;
  const pageSize = 1000;
  try {
    for (let i = 0; i < 50; i++) {
      const res = await fetch(`${base}/sitemap-slugs?offset=${offset}&limit=${pageSize}`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) break;
      const data = await res.json();
      const batch = Array.isArray(data?.slugs) ? data.slugs : [];
      all.push(...batch);
      if (!data?.hasMore || batch.length === 0) break;
      offset += batch.length;
    }
    if (all.length > 0) return all;
  } catch (err) {
    console.warn("[English CF D1] sitemap slugs fallback:", err instanceof Error ? err.message : err);
  }
  return DAILY_VOCAB_BANK.map((w) => ({ slug: getWordSlug(w.word) }));
}

function assertSecret(): { base: string; headers: Record<string, string> } {
  const secret = getEnglishCFSecret();
  if (!secret) {
    throw new Error("Missing ENGLISH_CF_API_SECRET environment variable on server");
  }
  return {
    base: getEnglishCFApiUrl(),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
  };
}

export async function upsertWordToCF(word: Partial<DictionaryWordRecord>) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/words`, {
    method: "POST",
    headers,
    body: JSON.stringify(word),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF upsert word HTTP ${res.status}`);
  return data;
}

export async function bulkUpsertWordsToCF(words: Array<Partial<DictionaryWordRecord>>) {
  const { base, headers } = assertSecret();
  const BATCH_SIZE = 100;
  let upserted = 0;
  let skipped = 0;
  let batches = 0;
  for (let i = 0; i < words.length; i += BATCH_SIZE) {
    const slice = words.slice(i, i + BATCH_SIZE);
    const res = await fetch(`${base}/admin/words/bulk`, {
      method: "POST",
      headers,
      body: JSON.stringify({ words: slice }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || `CF bulk words HTTP ${res.status}`);
    upserted += Number(data?.upserted || 0);
    skipped += Number(data?.skipped || 0);
    batches++;
  }
  return { upserted, skipped, batches };
}

export async function deleteWordFromCF(slug: string) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/words/${encodeURIComponent(getWordSlug(slug))}`, {
    method: "DELETE",
    headers,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF delete word HTTP ${res.status}`);
  return data;
}

export async function upsertPassageToCF(passage: Partial<EditorialPassageRecord>) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/passages`, {
    method: "POST",
    headers,
    body: JSON.stringify(passage),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF upsert passage HTTP ${res.status}`);
  return data;
}

export async function bulkUpsertPassagesToCF(passages: Array<Partial<EditorialPassageRecord>>) {
  const { base, headers } = assertSecret();
  const BATCH_SIZE = 50;
  let upserted = 0;
  let skipped = 0;
  let batches = 0;
  for (let i = 0; i < passages.length; i += BATCH_SIZE) {
    const slice = passages.slice(i, i + BATCH_SIZE);
    const res = await fetch(`${base}/admin/passages/bulk`, {
      method: "POST",
      headers,
      body: JSON.stringify({ passages: slice }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || `CF bulk passages HTTP ${res.status}`);
    upserted += Number(data?.upserted || 0);
    skipped += Number(data?.skipped || 0);
    batches++;
  }
  return { upserted, skipped, batches };
}

export async function deletePassageFromCF(id: string) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/passages/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF delete passage HTTP ${res.status}`);
  return data;
}

export async function fetchEnglishConfigFromCF(nocache = false): Promise<EnglishStudioUiConfig> {
  const base = getEnglishCFApiUrl();
  try {
    const res = await fetch(`${base}/config`, {
      ...(nocache ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF config HTTP ${res.status}`);
    const data = await res.json();
    return mergeEnglishUiConfig(data?.config);
  } catch {
    return DEFAULT_ENGLISH_UI_CONFIG;
  }
}

export async function saveEnglishConfigToCF(config: EnglishStudioUiConfig) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/config`, {
    method: "POST",
    headers,
    body: JSON.stringify({ config }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF save config HTTP ${res.status}`);
  return data;
}

export async function fetchCustomQuestionsFromCF(includeDrafts = false): Promise<CustomEnglishQuestionRecord[]> {
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  try {
    const res = await fetch(`${base}/questions${includeDrafts ? "?includeDrafts=1" : ""}`, {
      headers: includeDrafts && secret ? { Authorization: `Bearer ${secret}` } : undefined,
      ...(includeDrafts ? { cache: "no-store" as const } : { next: { revalidate: 120 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF questions HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function upsertQuestionToCF(question: Partial<CustomEnglishQuestionRecord>) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/questions`, {
    method: "POST",
    headers,
    body: JSON.stringify(question),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF upsert question HTTP ${res.status}`);
  return data;
}

export async function bulkUpsertQuestionsToCF(questions: Array<Partial<CustomEnglishQuestionRecord>>) {
  const { base, headers } = assertSecret();
  const BATCH_SIZE = 100;
  let upserted = 0;
  let skipped = 0;
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const res = await fetch(`${base}/admin/questions/bulk`, {
      method: "POST",
      headers,
      body: JSON.stringify({ questions: questions.slice(i, i + BATCH_SIZE) }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || `CF bulk questions HTTP ${res.status}`);
    upserted += Number(data?.upserted || 0);
    skipped += Number(data?.skipped || 0);
  }
  return { upserted, skipped };
}

export async function deleteQuestionFromCF(id: string) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/questions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF delete question HTTP ${res.status}`);
  return data;
}

export async function fetchListsFromCF(
  type?: EnglishListType,
  includeDrafts = false
): Promise<EnglishListItemRecord[]> {
  const base = getEnglishCFApiUrl();
  const secret = getEnglishCFSecret();
  const qs = new URLSearchParams();
  if (type) qs.set("type", type);
  if (includeDrafts) qs.set("includeDrafts", "1");
  try {
    const res = await fetch(`${base}/lists?${qs.toString()}`, {
      headers: includeDrafts && secret ? { Authorization: `Bearer ${secret}` } : undefined,
      ...(includeDrafts ? { cache: "no-store" as const } : { next: { revalidate: 120 } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CF lists HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function upsertListItemToCF(item: Partial<EnglishListItemRecord>) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/lists`, {
    method: "POST",
    headers,
    body: JSON.stringify(item),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF upsert list HTTP ${res.status}`);
  return data;
}

export async function bulkUpsertListItemsToCF(items: Array<Partial<EnglishListItemRecord>>) {
  const { base, headers } = assertSecret();
  const BATCH_SIZE = 100;
  let upserted = 0;
  let skipped = 0;
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const res = await fetch(`${base}/admin/lists/bulk`, {
      method: "POST",
      headers,
      body: JSON.stringify({ items: items.slice(i, i + BATCH_SIZE) }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || `CF bulk lists HTTP ${res.status}`);
    upserted += Number(data?.upserted || 0);
    skipped += Number(data?.skipped || 0);
  }
  return { upserted, skipped };
}

export async function deleteListItemFromCF(id: string) {
  const { base, headers } = assertSecret();
  const res = await fetch(`${base}/admin/lists/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `CF delete list HTTP ${res.status}`);
  return data;
}
