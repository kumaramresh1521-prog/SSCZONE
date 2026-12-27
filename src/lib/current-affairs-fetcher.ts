import crypto from "crypto";
import type { CaCategoryId, CurrentAffairsCard } from "./current-affairs-store";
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
    url: "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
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
];

// Auto-drop junk with zero SSC exam relevance
const DROP_PATTERNS = [
  /\b(murder|killed|raped|robbery|arrested|suicide|accident|crash|gang|fir filed|crime|theft|loot)\b/i,
  /\b(bollywood|actress|actor|trailer|teaser|box office|ott|bigg boss|celebrity|airport look|viral video|meme|wedding|divorce)\b/i,
  /\b(horoscope|zodiac|fashion|recipe|beauty tips|lifestyle|dating)\b/i,
  /\b(rally speech|slams|hits out|takes jibe|accuses|bjp vs congress|poll campaign)\b/i,
];

const CATEGORY_RULES: Array<{ id: CaCategoryId; regex: RegExp; gkHint: string }> = [
  {
    id: "appointments",
    regex: /\b(appointed|takes charge|sworn in|new chief|chairman|chairperson|director general|governor|chief justice|ambassador|ceo|president elect|secretary general|elected as)\b/i,
    gkHint: "Tip: Add appointing authority & relevant Constitutional Article / HQ.",
  },
  {
    id: "awards",
    regex: /\b(award|honour|honor|prize|nobel|padma|bharat ratna|sahitya akademi|jnanpith|khel ratna|arjuna|dronacharya|grammy|oscar|booker|gallantry|medallist|medal)\b/i,
    gkHint: "Tip: Verify award year, category, and first/last notable recipient.",
  },
  {
    id: "sports",
    regex: /\b(championship|tournament|open|grand slam|olympic|paralympic|asian games|commonwealth|world cup|trophy|fifa|icc|bcci|chess|badminton|tennis|hockey|gold medal|silver medal|bronze|clinches|wins title|host city)\b/i,
    gkHint: "Tip: Add winner, runner-up, venue/host country, and edition.",
  },
  {
    id: "science_defence",
    regex: /\b(isro|drdo|satellite|pslv|gslv|lvm3|rocket|space|mission|orbit|missile|agni|brahmos|submarine|naval|exercise|joint exercise|defence|aircraft|radar|lunar|mars|aditya|gaganyaan|navic|quantum)\b/i,
    gkHint: "ISRO HQ: Bengaluru (1969) · DRDO HQ: New Delhi (1958).",
  },
  {
    id: "economy",
    regex: /\b(rbi|repo rate|mpc|inflation|cpi|wpi|gdp|imf|world bank|upi|npci|sebi|nabard|fiscal deficit|gst|budget|forex|monetary policy|sovereign|bond|bank rate|credit rating)\b/i,
    gkHint: "RBI HQ: Mumbai (Est. 1 Apr 1935) · SEBI HQ: Mumbai.",
  },
  {
    id: "summits",
    regex: /\b(summit|g20|brics|sco|asean|bimstec|quad|cop\d+|un\s|united nations|mou|bilateral|treaty|agreement|declaration|dialogue|conference|conclave|host|delegation)\b/i,
    gkHint: "Tip: Record Host Country, Edition number, and Official Theme.",
  },
  {
    id: "indices",
    regex: /\b(index|ranking|rank(?:ed|s)?\s+\d+|report|survey|global innovation|happiness|hunger|hdi|passport|press freedom|gender gap|logistics|climate performance|corruption perception)\b/i,
    gkHint: "Tip: Memorize 3 facts — India’s Rank, #1 Country, and Publisher.",
  },
  {
    id: "schemes",
    regex: /\b(scheme|yojana|abhiyan|mission|portal|initiative|cabinet approves|launch(?:es|ed)|ministry of|subsidy|pension|scholarship|bima|awas|kisan|pm-|pradhan mantri|bill passed|act)\b/i,
    gkHint: "Tip: Note the Nodal Ministry, launch date, and key target beneficiary.",
  },
  {
    id: "books_days",
    regex: /\b(book|authored|author|novel|autobiography|biography|day observed|world .* day|national .* day|international day|theme of|commemorat)\b/i,
    gkHint: "Tip: Add exact Date + Official Theme (or Author + Publisher).",
  },
  {
    id: "national_gk",
    regex: /\b(gi tag|national park|tiger reserve|ramsar|unesco|heritage site|wildlife sanctuary|first in india|supreme court|constitutional amendment|census|bridge|tunnel|expressway|airport|port)\b/i,
    gkHint: "Tip: Link State / River / Article or UNESCO listing year.",
  },
];

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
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
    if (title && title.length >= 12) {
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

function classifyStory(
  title: string,
  desc: string,
  source: FeedSource
): { category: CaCategoryId; score: number; gkHint: string; dropped: boolean } {
  const combined = `${title} ${desc}`;
  if (DROP_PATTERNS.some((re) => re.test(combined))) {
    return { category: source.defaultCategory, score: 20, gkHint: "", dropped: true };
  }

  let matchedCat = source.defaultCategory;
  let gkHint = "Tip: Add 1 Static GK link (HQ / Est. Year / Article / Venue).";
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

function makeShortBullets(title: string, desc: string, sourceName: string): string[] {
  const cleanDesc = desc
    .replace(/\s+/g, " ")
    .replace(title, "")
    .trim();
  const sentences = cleanDesc
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20 && s.length <= 210);

  const bullets: string[] = [];
  for (const s of sentences.slice(0, 2)) {
    bullets.push(s);
  }
  if (bullets.length === 0) {
    bullets.push(title.trim());
  }
  bullets.push(`Fact sourced from ${sourceName} — verify key name/date/number before publishing.`);
  return bullets.slice(0, 3);
}

/**
 * Optional Gemini structured rewrite if GEMINI_API_KEY is configured in environment.
 * Falls back cleanly to deterministic rule-based formatting when unset (₹0 cost!).
 */
async function maybeRewriteWithGemini(
  title: string,
  desc: string,
  category: CaCategoryId
): Promise<Partial<CurrentAffairsCard> | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  try {
    const prompt = `You are an SSC CGL/CHSL Current Affairs editor. Rewrite the factual news below into an ORIGINAL copyright-safe exam capsule in JSON ONLY (no markdown fences).
Category: ${category}
Headline: ${title}
Context: ${desc.slice(0, 600)}
Return JSON: {"title_en":"max 12 words","title_hi":"hindi translation","bullets_en":["fact1","fact2","fact3"],"bullets_hi":["h1","h2","h3"],"static_gk_en":"1-line static GK link","static_gk_hi":"hindi static GK","ssc_score":80,"mcq":{"q_en":"...","q_hi":"...","options":["A","B","C","D"],"ans":0,"note":"..."}}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText);
    if (!parsed?.title_en || !Array.isArray(parsed?.bullets_en)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchOfficialCurrentAffairsDrafts(
  existingCards: CurrentAffairsCard[],
  autoApproveOfficialScore = 0
): Promise<{
  added: CurrentAffairsCard[];
  skippedLowScore: number;
  skippedDuplicate: number;
  sourcesChecked: Array<{ name: string; fetched: number; ok: boolean }>;
  usedAiRewrite: boolean;
}> {
  const existingHashes = new Set(
    existingCards.map(
      (c) =>
        c.dedup_hash ||
        crypto
          .createHash("sha256")
          .update(c.title_en.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80))
          .digest("hex")
          .slice(0, 16)
    )
  );

  const added: CurrentAffairsCard[] = [];
  const sourcesChecked: Array<{ name: string; fetched: number; ok: boolean }> = [];
  let skippedLowScore = 0;
  let skippedDuplicate = 0;
  let usedAiRewrite = false;
  const MAX_NEW_PER_RUN = 15;

  for (const src of FREE_RSS_SOURCES) {
    if (added.length >= MAX_NEW_PER_RUN) break;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      let xml = "";
      try {
        const r = await fetch(src.url, {
          signal: controller.signal,
          headers: { "User-Agent": "SSCZoneBot/1.0 (+https://ssczone.com)" },
        });
        if (!r.ok) {
          sourcesChecked.push({ name: src.name, fetched: 0, ok: false });
          continue;
        }
        xml = await r.text();
      } finally {
        clearTimeout(timer);
      }

      const items = parseRssItems(xml);
      sourcesChecked.push({ name: src.name, fetched: items.length, ok: true });

      for (const item of items) {
        if (added.length >= MAX_NEW_PER_RUN) break;
        const hash = crypto
          .createHash("sha256")
          .update(item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80))
          .digest("hex")
          .slice(0, 16);

        if (existingHashes.has(hash)) {
          skippedDuplicate += 1;
          continue;
        }

        const cls = classifyStory(item.title, item.desc, src);
        if (cls.dropped) {
          skippedLowScore += 1;
          continue;
        }

        existingHashes.add(hash);
        const ai = await maybeRewriteWithGemini(item.title, item.desc, cls.category);
        if (ai) usedAiRewrite = true;

        const nowIso = new Date().toISOString();
        const finalScore = Number(ai?.ssc_score ?? cls.score);
        const autoApprove =
          src.official && autoApproveOfficialScore > 0 && finalScore >= autoApproveOfficialScore;

        added.push({
          id: `ca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: parseDateToIso(item.pubDate),
          category: cls.category,
          title_en: String(ai?.title_en || item.title).slice(0, 140),
          title_hi: ai?.title_hi ? String(ai.title_hi) : undefined,
          bullets_en:
            Array.isArray(ai?.bullets_en) && ai.bullets_en.length > 0
              ? ai.bullets_en.slice(0, 4).map((x) => String(x))
              : makeShortBullets(item.title, item.desc, src.name),
          bullets_hi: Array.isArray(ai?.bullets_hi)
            ? ai.bullets_hi.slice(0, 4).map((x) => String(x))
            : undefined,
          static_gk_en: String(ai?.static_gk_en || cls.gkHint),
          static_gk_hi: ai?.static_gk_hi ? String(ai.static_gk_hi) : undefined,
          source_name: src.name,
          source_url: item.link || undefined,
          ssc_score: Math.min(100, Math.max(0, finalScore)),
          status: autoApprove ? "approved" : "draft",
          is_pinned: false,
          is_high_impact: finalScore >= 85,
          mcq: (ai?.mcq as any) || null,
          dedup_hash: hash,
          created_at: nowIso,
          updated_at: nowIso,
        });
      }
    } catch {
      sourcesChecked.push({ name: src.name, fetched: 0, ok: false });
    }
  }

  return { added, skippedLowScore, skippedDuplicate, sourcesChecked, usedAiRewrite };
}
