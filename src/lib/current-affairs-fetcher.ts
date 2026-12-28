import crypto from "crypto";
import type { CaCategoryId, CaMcq, CurrentAffairsCard } from "./current-affairs-store";
import { getIstTodayIso } from "./current-affairs-store";

interface FeedSource {
  name: string;
  url: string;
  official: boolean;
  defaultCategory: CaCategoryId;
}

// Strictly free, public official & high-yield RSS feeds (fact extraction only — never copies full articles!)
const FREE_RSS_SOURCES: FeedSource[] = [
  {
    name: "PIB India",
    url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
    official: true,
    defaultCategory: "schemes",
  },
  {
    name: "RBI Press Releases",
    url: "https://www.rbi.org.in/pressreleases_rss.xml",
    official: true,
    defaultCategory: "economy",
  },
  {
    name: "The Hindu National",
    url: "https://www.thehindu.com/news/national/feeder/default.rss",
    official: false,
    defaultCategory: "national_gk",
  },
  {
    name: "The Hindu Economy",
    url: "https://www.thehindu.com/business/Economy/feeder/default.rss",
    official: false,
    defaultCategory: "economy",
  },
  {
    name: "The Hindu Science",
    url: "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
    official: false,
    defaultCategory: "science_defence",
  },
  {
    name: "The Hindu Sport",
    url: "https://www.thehindu.com/sport/feeder/default.rss",
    official: false,
    defaultCategory: "sports",
  },
  {
    name: "Indian Express India",
    url: "https://indianexpress.com/section/india/feed/",
    official: false,
    defaultCategory: "national_gk",
  },
  {
    name: "Livemint Economy",
    url: "https://www.livemint.com/rss/economy",
    official: false,
    defaultCategory: "economy",
  },
];

// Auto-drop junk & routine low-yield banking plumbing with zero SSC exam relevance
const DROP_PATTERNS = [
  /\b(murder|killed|raped|robbery|arrested|suicide|accident|crash|gang|fir filed|crime|theft|loot|stabb?ed|assault)\b/i,
  /\b(bollywood|actress|actor|trailer|teaser|box office|ott|bigg boss|celebrity|airport look|viral video|meme|wedding|divorce|gossip)\b/i,
  /\b(horoscope|zodiac|fashion|recipe|beauty tips|lifestyle|dating|travel vlog)\b/i,
  /\b(rally speech|slams|hits out|takes jibe|accuses|bjp vs congress|poll campaign|attacks opposition)\b/i,
  /\b(opinion|editorial|letters to the editor|commentary|live updates|live blog|watch:|photos:|quiz:|explained:.*why)\b/i,
  /\b(weekly statistical supplement|auction of (?:state government|government of india dated) securities|dated securities|conversion\/switch of state government securities|money market operations|treasury bill(?:s)?\s+auction|underwriting auction|result of .* auction|liquidity adjustment facility|g-sec auction|sdl auction|overseas direct investment|open market operations|imposes monetary penalty on|rbi bulletin\s*[–-]\s*\w+\s+\d{4}|budget expectation)\b/i,
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "into", "over", "under", "about", "after", "before",
  "between", "against", "during", "without", "within", "through", "that", "this", "these",
  "those", "their", "there", "where", "which", "while", "will", "would", "could", "should",
  "have", "has", "had", "been", "being", "were", "was", "are", "not", "but", "its", "his",
  "her", "our", "your", "new", "says", "said", "govt", "government", "india", "indian",
  "union", "news", "press", "release", "today", "year", "years", "more", "than", "also",
]);

const CATEGORY_RULES: Array<{ id: CaCategoryId; regex: RegExp; gkHint: string }> = [
  {
    id: "economy",
    regex: /\b(rbi|reserve bank|banking regulation|repo rate|mpc|inflation|cpi|wpi|gdp|imf|world bank|upi|npci|sebi|nabard|fiscal deficit|gst|budget|forex|monetary policy|sovereign|bond|bank rate|credit rating|nbfc|commercial bank)\b/i,
    gkHint: "RBI HQ: Mumbai (Est. 1 Apr 1935) · Banking Regulation Act: 1949.",
  },
  {
    id: "appointments",
    regex: /\b(appointed|takes charge|sworn in|new chief|chairman|chairperson|director general|governor|chief justice|ambassador|ceo|president elect|secretary general|elected as)\b/i,
    gkHint: "",
  },
  {
    id: "awards",
    regex: /\b(award|honour|honor|prize|nobel|padma|bharat ratna|sahitya akademi|jnanpith|khel ratna|arjuna|dronacharya|grammy|oscar|booker|gallantry|medallist|medal)\b/i,
    gkHint: "",
  },
  {
    id: "sports",
    regex: /\b(championship|tournament|open|grand slam|olympic|paralympic|asian games|commonwealth|world cup|trophy|fifa|icc|bcci|chess|badminton|tennis|hockey|gold medal|silver medal|bronze|clinches|wins title|host city)\b/i,
    gkHint: "",
  },
  {
    id: "science_defence",
    regex: /\b(isro|drdo|satellite|pslv|gslv|lvm3|rocket|space|mission|orbit|missile|agni|brahmos|submarine|naval|exercise|joint exercise|defence|aircraft|radar|lunar|mars|aditya|gaganyaan|navic|quantum)\b/i,
    gkHint: "ISRO HQ: Bengaluru (Est. 1969) · DRDO HQ: New Delhi (Est. 1958).",
  },
  {
    id: "summits",
    regex: /\b(summit|g20|brics|sco|asean|bimstec|quad|cop\d+|un\s|united nations|mou|bilateral|treaty|agreement|declaration|dialogue|conference|conclave|host|delegation)\b/i,
    gkHint: "",
  },
  {
    id: "indices",
    regex: /\b(index|ranking|rank(?:ed|s)?\s+\d+|global innovation|happiness|hunger|hdi|passport|press freedom|gender gap|logistics|climate performance|corruption perception)\b/i,
    gkHint: "",
  },
  {
    id: "schemes",
    regex: /\b(scheme|yojana|abhiyan|mission|portal|initiative|cabinet approves|launch(?:es|ed)|ministry of|subsidy|pension|scholarship|bima|awas|kisan|pm-|pradhan mantri|bill passed|act)\b/i,
    gkHint: "",
  },
  {
    id: "books_days",
    regex: /\b(book|authored|author|novel|autobiography|biography|day observed|world .* day|national .* day|international day|theme of|commemorat)\b/i,
    gkHint: "",
  },
  {
    id: "national_gk",
    regex: /\b(gi tag|national park|tiger reserve|ramsar|unesco|heritage site|wildlife sanctuary|first in india|supreme court|constitutional amendment|census|bridge|tunnel|expressway|airport|port)\b/i,
    gkHint: "",
  },
];

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/-->/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, num) => {
      const code = parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : "";
}

function parseRssItems(xml: string): Array<{ title: string; link: string; desc: string; pubDate: string }> {
  const items: Array<{ title: string; link: string; desc: string; pubDate: string }> = [];
  const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of matches.slice(0, 25)) {
    const title = extractTag(raw, "title");
    const link = extractTag(raw, "link");
    const desc = extractTag(raw, "description");
    const pubDate = extractTag(raw, "pubDate");
    if (title && title.length >= 16) {
      items.push({ title, link, desc, pubDate });
    }
  }
  return items;
}

function parseDateToIso(pubDate: string): string {
  if (!pubDate) return getIstTodayIso();
  const parsed = Date.parse(pubDate);
  if (Number.isNaN(parsed)) return getIstTodayIso();
  const ist = new Date(parsed + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function makeTitleHash(title: string): string {
  return crypto
    .createHash("sha256")
    .update(title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80))
    .digest("hex")
    .slice(0, 16);
}

function extractSignificantTokens(text: string): Set<string> {
  const clean = text.toLowerCase().replace(/[^a-z0-9%\s]/g, " ");
  const out = new Set<string>();
  for (const tok of clean.split(/\s+/)) {
    if (tok.length >= 3 && !STOPWORDS.has(tok) && !/^\d{1,2}$/.test(tok)) {
      out.add(tok);
    }
  }
  return out;
}

function jaccardAndOverlap(a: Set<string>, b: Set<string>): { overlap: number; jaccard: number } {
  if (a.size === 0 || b.size === 0) return { overlap: 0, jaccard: 0 };
  let overlap = 0;
  for (const tok of a) {
    if (b.has(tok)) overlap += 1;
  }
  const union = a.size + b.size - overlap;
  return { overlap, jaccard: union > 0 ? overlap / union : 0 };
}

function isCleanHeadline(title: string): boolean {
  const t = title.trim();
  if (t.length < 18 || t.length > 160) return false;
  if (t.endsWith("?")) return false;
  return true;
}

function classifyStory(
  title: string,
  desc: string,
  source: FeedSource
): { category: CaCategoryId; score: number; gkHint: string; dropped: boolean } {
  const combined = `${title} ${desc}`;
  if (DROP_PATTERNS.some((re) => re.test(combined)) || !isCleanHeadline(title)) {
    return { category: source.defaultCategory, score: 20, gkHint: "", dropped: true };
  }

  let matchedCat = source.defaultCategory;
  let gkHint = "";
  let hits = 0;

  for (const rule of CATEGORY_RULES) {
    if (rule.regex.test(combined)) {
      if (hits === 0) {
        matchedCat = rule.id;
        gkHint = rule.gkHint;
      }
      hits += 1;
    }
  }

  let score = source.official ? 64 : 44;
  score += Math.min(28, hits * 14);
  if (/\b\d+(?:\.\d+)?%|\b\d{4}\b|\brank\b|\bcrore\b|\bbillion\b|\bkm\b/i.test(combined)) {
    score += 8;
  }
  if (/india|national|union|ministry|cabinet|president|prime minister/i.test(combined)) {
    score += 6;
  }
  score = Math.min(98, Math.max(0, score));

  return {
    category: matchedCat,
    score,
    gkHint,
    dropped: score < 60,
  };
}

function makeCleanBullets(
  title: string,
  desc: string,
  sourceName: string,
  corroboratedBy: string[],
  isVerifiedForAutoPublish: boolean
): string[] {
  const cleanDesc = desc.replace(/\s+/g, " ").trim();
  // Keep sentences intact! Only strip a sentence if it is literally identical to the title.
  const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const sentences = cleanDesc
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 22 &&
        s.length <= 260 &&
        s.toLowerCase().replace(/[^a-z0-9]/g, "") !== normTitle
    );

  const bullets: string[] = [];
  for (const s of sentences.slice(0, 5)) {
    bullets.push(s);
  }
  if (bullets.length === 0) {
    bullets.push(title.trim());
  }
  if (corroboratedBy.length > 0) {
    bullets.push(`Cross-verified across ${sourceName} and ${corroboratedBy.join(", ")}.`);
  } else if (isVerifiedForAutoPublish) {
    bullets.push(`Official release via ${sourceName}.`);
  }
  return bullets.slice(0, 6);
}

async function callGeminiInteractionsJson<T>(
  prompt: string,
  schema: Record<string, unknown>,
  onError?: (msg: string) => void
): Promise<T | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "Api-Revision": "2026-05-20",
        },
        body: JSON.stringify({
          model,
          input: prompt,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema,
          },
        }),
      }
    );
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      onError?.(`HTTP ${res.status}: ${errBody.replace(/\s+/g, " ").slice(0, 140)}`);
      return null;
    }
    const data: any = await res.json();
    let rawText = "";
    // Official REST v1beta Interactions response: data.steps[].content[].text (type="model_output", content.type="text")
    if (Array.isArray(data?.steps)) {
      for (let i = data.steps.length - 1; i >= 0; i--) {
        const step = data.steps[i];
        if (!step || (step.type && step.type !== "model_output")) continue;
        if (Array.isArray(step.content)) {
          const textParts = step.content
            .filter((p: any) => p && (!p.type || p.type === "text") && typeof p.text === "string")
            .map((p: any) => p.text)
            .join("");
          if (textParts.trim()) {
            rawText = textParts.trim();
            break;
          }
        } else if (typeof step.text === "string" && step.text.trim()) {
          rawText = step.text.trim();
          break;
        }
      }
    }
    // Compatibility fallback if gateway exposes output_text / outputs
    if (!rawText && typeof data?.output_text === "string" && data.output_text.trim()) {
      rawText = data.output_text.trim();
    }
    if (!rawText && Array.isArray(data?.outputs) && data.outputs.length > 0) {
      const last = data.outputs[data.outputs.length - 1];
      if (typeof last?.text === "string") rawText = last.text.trim();
    }
    if (!rawText) {
      onError?.(`Empty text (keys: ${Object.keys(data || {}).slice(0, 6).join(",")})`);
      return null;
    }
    const cleanedJson = rawText.replace(/^```(?:json)?\s*|\s*```$/gi, "").trim();
    return JSON.parse(cleanedJson) as T;
  } catch (err: any) {
    onError?.(String(err?.name === "AbortError" ? "Timeout (>10s)" : err?.message || "Fetch error").slice(0, 140));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface AiRewriteResult {
  title_en: string;
  title_hi?: string;
  bullets_en: string[];
  bullets_hi?: string[];
  static_gk_en?: string;
  static_gk_hi?: string;
  ssc_score?: number;
  mcq?: CaMcq | null;
}

interface AiVerifyResult {
  facts_supported: boolean;
  mcq_valid: boolean;
  exam_relevant: boolean;
  confidence: number;
}

/**
 * 2-pass Gemini rewrite + independent cross-verification (only runs when GEMINI_API_KEY is set).
 * Never hallucinates MCQs: if Pass 2 rejects either the facts or the MCQ, it drops the unverified part.
 */
async function maybeRewriteAndVerifyWithGemini(
  title: string,
  desc: string,
  category: CaCategoryId,
  sourceName: string,
  onError?: (msg: string) => void
): Promise<{ rewrite: AiRewriteResult; verified: AiVerifyResult } | null> {
  if (!process.env.GEMINI_API_KEY?.trim()) return null;

  const rewritePrompt = `You are a strict SSC CGL/CHSL Current Affairs editor.
Rewrite ONLY facts explicitly present in the source headline and context below into an original, copyright-safe bilingual study update.
Include 3 concise factual bullets for short news, or 4 to 6 key factual bullets for rich reports, schemes, awards, or summits (no filler).
ssc_score MUST be an integer from 0 to 100 (for example 85, NEVER 8.5).
DO NOT invent any number, date, rank, ministry, or name not present in the source text.
Category: ${category}
Source: ${sourceName}
Headline: ${title}
Context: ${desc.slice(0, 950)}`;

  const rewrite = await callGeminiInteractionsJson<AiRewriteResult>(
    rewritePrompt,
    {
      type: "object",
      required: ["title_en", "bullets_en", "ssc_score"],
      properties: {
        title_en: { type: "string" },
        title_hi: { type: "string" },
        bullets_en: { type: "array", items: { type: "string" } },
        bullets_hi: { type: "array", items: { type: "string" } },
        static_gk_en: { type: "string" },
        static_gk_hi: { type: "string" },
        ssc_score: { type: "number" },
        mcq: {
          type: "object",
          required: ["q_en", "options", "ans"],
          properties: {
            q_en: { type: "string" },
            q_hi: { type: "string" },
            options: { type: "array", items: { type: "string" } },
            ans: { type: "integer" },
            note: { type: "string" },
          },
        },
      },
    },
    onError
  );

  if (!rewrite?.title_en || !Array.isArray(rewrite.bullets_en) || rewrite.bullets_en.length === 0) {
    return null;
  }

  // Pass 2: Independent factual & MCQ verification
  const mcqSnippet =
    rewrite.mcq && Array.isArray(rewrite.mcq.options) && rewrite.mcq.options.length === 4
      ? JSON.stringify(rewrite.mcq)
      : "null";

  const verifyPrompt = `You are a strict fact-checker for an SSC exam app.
Compare the drafted summary and MCQ against the ORIGINAL source text.
Return facts_supported=true ONLY if every claim/date/number/name in bullets_en is directly supported by the source text.
Return mcq_valid=true ONLY if the MCQ has 4 distinct non-ambiguous options, ans (0-3) is unambiguously correct according to the source text, and it tests a factual exam point.
Return exam_relevant=true ONLY if relevant to SSC CGL/CHSL/MTS/CPO (no crime/gossip/opinion/rally politics).
ORIGINAL HEADLINE: ${title}
ORIGINAL CONTEXT: ${desc.slice(0, 950)}
DRAFTED TITLE: ${rewrite.title_en}
DRAFTED BULLETS: ${JSON.stringify(rewrite.bullets_en)}
DRAFTED MCQ: ${mcqSnippet}`;

  const verified = await callGeminiInteractionsJson<AiVerifyResult>(
    verifyPrompt,
    {
      type: "object",
      required: ["facts_supported", "mcq_valid", "exam_relevant", "confidence"],
      properties: {
        facts_supported: { type: "boolean" },
        mcq_valid: { type: "boolean" },
        exam_relevant: { type: "boolean" },
        confidence: { type: "number" },
      },
    },
    onError
  );

  if (!verified) {
    // Pass 2 unavailable: keep rewrite safe by dropping unverified MCQ & requiring review
    return {
      rewrite: { ...rewrite, mcq: null },
      verified: { facts_supported: false, mcq_valid: false, exam_relevant: true, confidence: 0 },
    };
  }

  return { rewrite, verified };
}

interface CandidateItem {
  source: FeedSource;
  title: string;
  link: string;
  desc: string;
  pubDate: string;
  hash: string;
  tokens: Set<string>;
  cls: ReturnType<typeof classifyStory>;
}

export interface FetchCaOptions {
  crossVerify?: boolean;
  strictAutoApprove?: boolean;
  minOfficialScore?: number;
  minCrossVerifiedScore?: number;
  maxNewPerRun?: number;
}

export async function fetchOfficialCurrentAffairsDrafts(
  existingCards: CurrentAffairsCard[],
  autoApproveOfficialScore = 0,
  options: FetchCaOptions = {}
): Promise<{
  added: CurrentAffairsCard[];
  addedApproved: number;
  addedDraft: number;
  crossVerifiedCount: number;
  skippedLowScore: number;
  skippedDuplicate: number;
  sourcesChecked: Array<{ name: string; fetched: number; ok: boolean }>;
  usedAiRewrite: boolean;
  aiModel: string;
  aiLastError: string | null;
}> {
  const crossVerify = options.crossVerify !== false;
  const strictAutoApprove = Boolean(options.strictAutoApprove);
  const minOfficialScore = Math.max(75, options.minOfficialScore ?? (autoApproveOfficialScore || 78));
  const minCrossVerifiedScore = Math.max(72, options.minCrossVerifiedScore ?? 75);
  const maxNewPerRun = Math.max(1, Math.min(20, options.maxNewPerRun ?? 6));
  const aiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  let aiLastError: string | null = null;
  const recordAiErr = (msg: string) => {
    if (!aiLastError) aiLastError = msg;
  };
  const todayIstMs = Date.parse(`${getIstTodayIso()}T00:00:00+05:30`);
  const maxAgeDays = 4;

  const existingHashes = new Set(
    existingCards.map((c) => c.dedup_hash || makeTitleHash(c.title_en))
  );
  const existingTokenSets = existingCards
    .slice(0, 120)
    .map((c) => extractSignificantTokens(c.title_en));

  const sourcesChecked: Array<{ name: string; fetched: number; ok: boolean }> = [];
  const rawCandidates: CandidateItem[] = [];
  let skippedLowScore = 0;
  let skippedDuplicate = 0;
  let usedAiRewrite = false;

  // Phase 1: Fetch ALL RSS feeds in parallel (~3s total instead of ~20s)
  const feedResults = await Promise.all(
    FREE_RSS_SOURCES.map(async (src) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const r = await fetch(src.url, {
          signal: controller.signal,
          headers: {
            Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          },
        });
        if (!r.ok) return { src, ok: false, items: [] as ReturnType<typeof parseRssItems> };
        const xml = await r.text();
        return { src, ok: true, items: parseRssItems(xml) };
      } catch {
        return { src, ok: false, items: [] as ReturnType<typeof parseRssItems> };
      } finally {
        clearTimeout(timer);
      }
    })
  );

  for (const fr of feedResults) {
    sourcesChecked.push({ name: fr.src.name, fetched: fr.items.length, ok: fr.ok });
    if (!fr.ok) continue;

    for (const item of fr.items) {
      // Skip stale stories older than 4 days so daily feed stays fresh
      const isoDate = parseDateToIso(item.pubDate);
      const itemMs = Date.parse(`${isoDate}T00:00:00+05:30`);
      if (Number.isFinite(itemMs) && (todayIstMs - itemMs) / 86400000 > maxAgeDays) {
        skippedLowScore += 1;
        continue;
      }

      const hash = makeTitleHash(item.title);
      if (existingHashes.has(hash)) {
        skippedDuplicate += 1;
        continue;
      }

      const tokens = extractSignificantTokens(item.title);
      const isFuzzyDup = existingTokenSets.some((et) => {
        const { overlap, jaccard } = jaccardAndOverlap(tokens, et);
        return overlap >= 4 || jaccard >= 0.55;
      });
      if (isFuzzyDup) {
        skippedDuplicate += 1;
        continue;
      }

      const cls = classifyStory(item.title, item.desc, fr.src);
      if (cls.dropped) {
        skippedLowScore += 1;
        continue;
      }

      rawCandidates.push({
        source: fr.src,
        title: item.title,
        link: item.link,
        desc: item.desc,
        pubDate: item.pubDate,
        hash,
        tokens,
        cls,
      });
    }
  }

  // Phase 2: Cross-verify stories across independent sources & prioritize official/corroborated items
  const acceptedHashes = new Set<string>();
  const acceptedTokens: Set<string>[] = [];
  const added: CurrentAffairsCard[] = [];
  let addedApproved = 0;
  let addedDraft = 0;
  let crossVerifiedCount = 0;

  // Compute corroboration links for every candidate
  const enriched = rawCandidates.map((cand) => {
    const corroboratedSet = new Set<string>();
    if (crossVerify) {
      for (const other of rawCandidates) {
        if (other.source.name === cand.source.name) continue;
        const { overlap, jaccard } = jaccardAndOverlap(cand.tokens, other.tokens);
        if (overlap >= 3 || jaccard >= 0.34) {
          corroboratedSet.add(other.source.name);
        }
      }
    }
    const corroboratedBy = Array.from(corroboratedSet);
    const boostedScore = Math.min(98, cand.cls.score + (corroboratedBy.length > 0 ? 12 : 0));
    return {
      ...cand,
      corroboratedBy,
      boostedScore,
    };
  });

  // Sort: official + cross-verified + highest SSC score first
  enriched.sort((a, b) => {
    const rankA = (a.source.official ? 200 : 0) + (a.corroboratedBy.length > 0 ? 100 : 0) + a.boostedScore;
    const rankB = (b.source.official ? 200 : 0) + (b.corroboratedBy.length > 0 ? 100 : 0) + b.boostedScore;
    return rankB - rankA;
  });

  // Pre-select up to maxNewPerRun unique top-ranked candidates, then process AI in parallel batches of 3
  const selectedCands: typeof enriched = [];
  for (const cand of enriched) {
    if (selectedCands.length >= maxNewPerRun) break;
    if (existingHashes.has(cand.hash) || acceptedHashes.has(cand.hash)) {
      skippedDuplicate += 1;
      continue;
    }
    const isSameRunDup = acceptedTokens.some((at) => {
      const { overlap, jaccard } = jaccardAndOverlap(cand.tokens, at);
      return overlap >= 3 || jaccard >= 0.48;
    });
    if (isSameRunDup) {
      skippedDuplicate += 1;
      continue;
    }
    acceptedHashes.add(cand.hash);
    acceptedTokens.push(cand.tokens);
    existingHashes.add(cand.hash);
    selectedCands.push(cand);
  }

  for (let b = 0; b < selectedCands.length; b += 3) {
    const slice = selectedCands.slice(b, b + 3);
    const aiBundles = await Promise.all(
      slice.map((cand) =>
        maybeRewriteAndVerifyWithGemini(
          cand.title,
          cand.desc,
          cand.cls.category,
          cand.source.name,
          recordAiErr
        )
      )
    );

    for (let i = 0; i < slice.length; i++) {
      const cand = slice[i];
      const aiBundle = aiBundles[i];
      if (aiBundle) usedAiRewrite = true;

      // If AI Pass 2 explicitly flagged the item as not exam-relevant, drop it
      if (aiBundle && !aiBundle.verified.exam_relevant) {
        skippedLowScore += 1;
        continue;
      }

      const rawAiScore = Number(aiBundle?.rewrite.ssc_score);
      const normalizedAiScore =
        Number.isFinite(rawAiScore) && rawAiScore > 0
          ? rawAiScore <= 10
            ? Math.round(rawAiScore * 10)
            : Math.round(rawAiScore)
          : cand.boostedScore;
      const finalScore = Math.min(100, Math.max(0, normalizedAiScore));

      const isCrossVerified = cand.corroboratedBy.length > 0;
      const officialPasses = cand.source.official && finalScore >= minOfficialScore;
      const crossPasses = isCrossVerified && finalScore >= minCrossVerifiedScore;

      let shouldAutoApprove = false;
      if (strictAutoApprove) {
        const aiAllows = aiBundle
          ? aiBundle.verified.facts_supported &&
            aiBundle.verified.exam_relevant &&
            aiBundle.verified.confidence >= 75
          : true;
        shouldAutoApprove = aiAllows && (officialPasses || crossPasses);
      } else if (autoApproveOfficialScore > 0) {
        shouldAutoApprove = cand.source.official && finalScore >= autoApproveOfficialScore;
      }

      // Never attach an unverified MCQ — only attach when AI Pass 2 confirms mcq_valid=true
      let cleanMcq: CaMcq | null = null;
      if (
        aiBundle?.verified.mcq_valid &&
        aiBundle.verified.facts_supported &&
        aiBundle.rewrite.mcq &&
        Array.isArray(aiBundle.rewrite.mcq.options) &&
        aiBundle.rewrite.mcq.options.length === 4
      ) {
        const opts = aiBundle.rewrite.mcq.options.map((o) => String(o || "").trim());
        const distinct = new Set(opts.map((o) => o.toLowerCase()));
        const ans = Number(aiBundle.rewrite.mcq.ans);
        if (distinct.size === 4 && opts.every(Boolean) && ans >= 0 && ans <= 3) {
          cleanMcq = {
            q_en: String(aiBundle.rewrite.mcq.q_en || "").trim(),
            q_hi: aiBundle.rewrite.mcq.q_hi ? String(aiBundle.rewrite.mcq.q_hi).trim() : undefined,
            options: opts as [string, string, string, string],
            ans: ans as 0 | 1 | 2 | 3,
            note: aiBundle.rewrite.mcq.note ? String(aiBundle.rewrite.mcq.note).trim() : undefined,
          };
        }
      }

      if (isCrossVerified) crossVerifiedCount += 1;
      if (shouldAutoApprove) addedApproved += 1;
      else addedDraft += 1;

      const nowIso = new Date().toISOString();
      const bulletsEn =
        aiBundle && aiBundle.rewrite.bullets_en.length > 0
          ? aiBundle.rewrite.bullets_en.slice(0, 6).map((x) => String(x).trim()).filter(Boolean)
          : makeCleanBullets(
              cand.title,
              cand.desc,
              cand.source.name,
              cand.corroboratedBy,
              shouldAutoApprove
            );

      added.push({
        id: `ca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: parseDateToIso(cand.pubDate),
        category: cand.cls.category,
        title_en: String(aiBundle?.rewrite.title_en || cand.title).slice(0, 140),
        title_hi: aiBundle?.rewrite.title_hi ? String(aiBundle.rewrite.title_hi) : undefined,
        bullets_en: bulletsEn,
        bullets_hi: Array.isArray(aiBundle?.rewrite.bullets_hi)
          ? aiBundle.rewrite.bullets_hi.slice(0, 6).map((x) => String(x))
          : undefined,
        static_gk_en:
          String(aiBundle?.rewrite.static_gk_en || cand.cls.gkHint || "").trim() || undefined,
        static_gk_hi: aiBundle?.rewrite.static_gk_hi ? String(aiBundle.rewrite.static_gk_hi) : undefined,
        source_name:
          cand.corroboratedBy.length > 0
            ? `${cand.source.name} + ${cand.corroboratedBy[0]}`
            : cand.source.name,
        source_url: cand.link || undefined,
        ssc_score: finalScore,
        status: shouldAutoApprove ? "approved" : "draft",
        is_pinned: false,
        is_high_impact: finalScore >= 85 || isCrossVerified,
        mcq: cleanMcq,
        dedup_hash: cand.hash,
        created_at: nowIso,
        updated_at: nowIso,
      });
    }
  }

  return {
    added,
    addedApproved,
    addedDraft,
    crossVerifiedCount,
    skippedLowScore,
    skippedDuplicate,
    sourcesChecked,
    usedAiRewrite,
    aiModel,
    aiLastError,
  };
}
