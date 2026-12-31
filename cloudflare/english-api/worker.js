// SSCZone English Studio & Dictionary API (Cloudflare Worker + D1)
// Bindings required:
//   - DB: D1 Database (ssczone-english-db)
//   - ADMIN_API_SECRET: Secret text token for server-to-server admin writes

const PUBLIC_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function safeParseJson(str, fallback) {
  if (!str || typeof str !== "string") return fallback;
  try { return JSON.parse(str); } catch { return fallback; }
}

function slugify(input) {
  return String(input || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getFirstLetter(word) {
  const ch = String(word || "").trim().charAt(0).toUpperCase();
  return ch >= "A" && ch <= "Z" ? ch : "#";
}

function timingSafeEqual(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (!sa || !sb || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

function isAdmin(request, env) {
  const expected = env.ADMIN_API_SECRET || "";
  if (!expected) return false;
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  return timingSafeEqual(auth.slice(7).trim(), expected);
}

function normalizePos(pos) {
  const p = String(pos || "Noun").trim().toLowerCase();
  if (p.startsWith("v")) return "Verb";
  if (p.startsWith("adj")) return "Adjective";
  if (p.startsWith("adv")) return "Adverb";
  return "Noun";
}

function rowToWord(row) {
  if (!row) return null;
  const synonyms = safeParseJson(row.synonyms_json, []);
  const antonyms = safeParseJson(row.antonyms_json, []);
  const examplesBilingual = safeParseJson(row.examples_bilingual_json, []);
  const wordFamily = safeParseJson(row.word_family_json, []);
  return {
    id: row.id, slug: row.slug, word: row.word, firstLetter: row.first_letter, pos: row.pos,
    pronunciationHi: row.pronunciation_hi || "", ipa: row.ipa || "", hindiMeaning: row.hindi_meaning || "",
    definition: row.definition || "", hinglishTrick: row.hinglish_trick || "",
    synonyms: Array.isArray(synonyms) ? synonyms : [], antonyms: Array.isArray(antonyms) ? antonyms : [],
    example: row.example || "", examplesBilingual: Array.isArray(examplesBilingual) ? examplesBilingual : [],
    usageNote: row.usage_note || "", wordFamily: Array.isArray(wordFamily) ? wordFamily : [],
    imageUrl: row.image_url || undefined, audioUrl: row.audio_url || undefined,
    examTag: row.exam_tag || "SSC CGL / CHSL", category: row.category || "daily",
    dayGroup: Number.isFinite(row.day_group) ? row.day_group : 0, dateLabel: row.date_label || "",
    isPublished: row.is_published === 1 || row.is_published === true,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function rowToPassage(row) {
  if (!row) return null;
  const paragraphs = safeParseJson(row.paragraphs_json, []);
  const vocabWords = safeParseJson(row.vocab_json, []);
  const questions = safeParseJson(row.questions_json, []);
  return {
    id: row.id, title: row.title, category: row.category || "Economy & Tech",
    level: row.level || "Moderate", examFit: row.exam_fit || "SSC CGL Tier 2 · IBPS PO",
    readTime: row.read_time || "3 min read", sourceLabel: row.date_label || "SSCZone Editorial",
    dateLabel: row.date_label || "",
    paragraphs: Array.isArray(paragraphs) ? paragraphs : [], hindiSummary: row.hindi_summary || "",
    vocabWords: Array.isArray(vocabWords) ? vocabWords : [],
    questions: Array.isArray(questions) ? questions : [],
    isPublished: row.is_published === 1 || row.is_published === true,
    sortOrder: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function rowToQuestion(row) {
  if (!row) return null;
  const opts = safeParseJson(row.options_json, ["", "", "", ""]);
  return {
    id: row.id,
    topicTitle: row.topic_title,
    topicSlug: row.topic_slug || "ssc-synonym",
    questionText: row.question_text,
    options: Array.isArray(opts) && opts.length >= 4 ? opts.slice(0, 4) : ["", "", "", ""],
    correctIndex: Math.max(0, Math.min(3, Number(row.correct_index) || 0)),
    explanation: row.explanation || "",
    examTag: row.exam_tag || "SSC CGL Practice",
    difficulty: row.difficulty || "medium",
    isPublished: row.is_published === 1 || row.is_published === true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToListItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    listType: row.list_type,
    title: row.title,
    payload: safeParseJson(row.payload_json, {}),
    sortOrder: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    isPublished: row.is_published === 1 || row.is_published === true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildWordUpsertStmt(db, input, nowIso) {
  const word = String(input?.word || "").trim();
  if (!word) return null;
  const slug = slugify(input?.slug || word);
  if (!slug) return null;
  const id = String(input?.id || "w-" + slug).trim();
  const firstLetter = getFirstLetter(word);
  const pos = normalizePos(input?.pos);
  const synonyms = Array.isArray(input?.synonyms) ? input.synonyms.map((s) => String(s).trim()).filter(Boolean) : [];
  const antonyms = Array.isArray(input?.antonyms) ? input.antonyms.map((s) => String(s).trim()).filter(Boolean) : [];
  const examplesBilingual = Array.isArray(input?.examplesBilingual)
    ? input.examplesBilingual.filter((ex) => ex && ex.en).map((ex) => ({ en: String(ex.en).trim(), hi: String(ex.hi || "").trim() }))
    : [];
  const wordFamily = Array.isArray(input?.wordFamily) ? input.wordFamily.map((s) => String(s).trim()).filter(Boolean) : [];
  const example = String(input?.example || examplesBilingual[0]?.en || "").trim();
  const isPublished = input?.isPublished === false || input?.isPublished === 0 ? 0 : 1;
  const dayGroup = Number.isFinite(Number(input?.dayGroup)) ? Math.max(0, Math.min(365, Math.floor(Number(input.dayGroup)))) : 0;
  return db.prepare(`INSERT INTO dictionary_words (
    id, slug, word, first_letter, pos, pronunciation_hi, ipa, hindi_meaning,
    definition, hinglish_trick, synonyms_json, antonyms_json, example,
    examples_bilingual_json, usage_note, word_family_json, image_url, audio_url,
    exam_tag, category, day_group, date_label, is_published, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(slug) DO UPDATE SET
    word = excluded.word, first_letter = excluded.first_letter, pos = excluded.pos,
    pronunciation_hi = excluded.pronunciation_hi, ipa = excluded.ipa, hindi_meaning = excluded.hindi_meaning,
    definition = excluded.definition, hinglish_trick = excluded.hinglish_trick,
    synonyms_json = excluded.synonyms_json, antonyms_json = excluded.antonyms_json,
    example = excluded.example, examples_bilingual_json = excluded.examples_bilingual_json,
    usage_note = excluded.usage_note, word_family_json = excluded.word_family_json,
    image_url = excluded.image_url, audio_url = excluded.audio_url, exam_tag = excluded.exam_tag,
    category = excluded.category, day_group = excluded.day_group, date_label = excluded.date_label,
    is_published = excluded.is_published, updated_at = excluded.updated_at`).bind(
    id, slug, word, firstLetter, pos,
    String(input?.pronunciationHi || "").trim(), String(input?.ipa || "").trim(),
    String(input?.hindiMeaning || "").trim(), String(input?.definition || "").trim(),
    String(input?.hinglishTrick || "").trim(), JSON.stringify(synonyms), JSON.stringify(antonyms),
    example, JSON.stringify(examplesBilingual), String(input?.usageNote || "").trim(),
    JSON.stringify(wordFamily), String(input?.imageUrl || "").trim(), String(input?.audioUrl || "").trim(),
    String(input?.examTag || "SSC CGL / CHSL").trim(), String(input?.category || "daily").trim().toLowerCase(),
    dayGroup, String(input?.dateLabel || "").trim(), isPublished,
    String(input?.createdAt || nowIso), nowIso
  );
}

function buildPassageUpsertStmt(db, input, nowIso) {
  const title = String(input?.title || "").trim();
  if (!title) return null;
  const id = String(input?.id || "ed-" + slugify(title).slice(0, 48)).trim();
  if (!id) return null;
  const paragraphs = Array.isArray(input?.paragraphs) ? input.paragraphs.map((p) => String(p).trim()).filter(Boolean) : [];
  const vocabWords = Array.isArray(input?.vocabWords) ? input.vocabWords : (Array.isArray(input?.vocab) ? input.vocab : []);
  const questions = Array.isArray(input?.questions) ? input.questions : [];
  const sourceLabel = String(input?.sourceLabel || input?.dateLabel || "SSCZone Editorial").trim();
  const isPublished = input?.isPublished === false || input?.isPublished === 0 ? 0 : 1;
  const sortOrder = Number.isFinite(Number(input?.sortOrder)) ? Math.floor(Number(input.sortOrder)) : 0;
  return db.prepare(`INSERT INTO editorial_passages (
    id, title, category, level, exam_fit, read_time, date_label,
    paragraphs_json, hindi_summary, vocab_json, questions_json,
    is_published, sort_order, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title, category = excluded.category, level = excluded.level,
    exam_fit = excluded.exam_fit, read_time = excluded.read_time, date_label = excluded.date_label,
    paragraphs_json = excluded.paragraphs_json, hindi_summary = excluded.hindi_summary,
    vocab_json = excluded.vocab_json, questions_json = excluded.questions_json,
    is_published = excluded.is_published, sort_order = excluded.sort_order, updated_at = excluded.updated_at`).bind(
    id, title, String(input?.category || "Economy & Tech").trim(), String(input?.level || "Moderate").trim(),
    String(input?.examFit || "SSC CGL Tier 2 · IBPS PO").trim(), String(input?.readTime || "3 min read").trim(),
    sourceLabel, JSON.stringify(paragraphs), String(input?.hindiSummary || "").trim(),
    JSON.stringify(vocabWords), JSON.stringify(questions), isPublished, sortOrder,
    String(input?.createdAt || nowIso), nowIso
  );
}

function buildQuestionUpsertStmt(db, input, nowIso) {
  const qText = String(input?.questionText || "").trim();
  const opts = Array.isArray(input?.options) ? input.options.map((o) => String(o || "").trim()) : [];
  if (!qText || opts.length < 4 || opts.slice(0, 4).some((o) => !o)) return null;
  const id = String(input?.id || "eq-" + slugify(qText).slice(0, 40) + "-" + Date.now().toString(36)).trim();
  const correctIndex = Math.max(0, Math.min(3, Math.floor(Number(input?.correctIndex) || 0)));
  const isPublished = input?.isPublished === false || input?.isPublished === 0 ? 0 : 1;
  return db.prepare(`INSERT INTO english_questions (
    id, topic_title, topic_slug, question_text, options_json, correct_index,
    explanation, exam_tag, difficulty, is_published, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    topic_title = excluded.topic_title, topic_slug = excluded.topic_slug,
    question_text = excluded.question_text, options_json = excluded.options_json,
    correct_index = excluded.correct_index, explanation = excluded.explanation,
    exam_tag = excluded.exam_tag, difficulty = excluded.difficulty,
    is_published = excluded.is_published, updated_at = excluded.updated_at`).bind(
    id,
    String(input?.topicTitle || "English Practice").trim(),
    String(input?.topicSlug || "ssc-synonym").trim(),
    qText,
    JSON.stringify(opts.slice(0, 4)),
    correctIndex,
    String(input?.explanation || "").trim(),
    String(input?.examTag || "SSC CGL Practice").trim(),
    String(input?.difficulty || "medium").trim().toLowerCase(),
    isPublished,
    String(input?.createdAt || nowIso),
    nowIso
  );
}

const VALID_LIST_TYPES = new Set(["idioms", "ows", "phrasal", "pairs", "rules"]);

function buildListUpsertStmt(db, input, nowIso) {
  const listType = String(input?.listType || "").trim().toLowerCase();
  if (!VALID_LIST_TYPES.has(listType)) return null;
  const payload = input?.payload && typeof input.payload === "object" ? input.payload : {};
  const title = String(input?.title || payload.idiom || payload.term || payload.verb || (payload.wordA && payload.wordB ? `${payload.wordA} vs ${payload.wordB}` : "") || payload.title || "").trim();
  if (!title) return null;
  const id = String(input?.id || `${listType}-${slugify(title).slice(0, 48)}`).trim();
  const sortOrder = Number.isFinite(Number(input?.sortOrder)) ? Math.floor(Number(input.sortOrder)) : 0;
  const isPublished = input?.isPublished === false || input?.isPublished === 0 ? 0 : 1;
  return db.prepare(`INSERT INTO english_lists (
    id, list_type, title, payload_json, sort_order, is_published, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    list_type = excluded.list_type, title = excluded.title,
    payload_json = excluded.payload_json, sort_order = excluded.sort_order,
    is_published = excluded.is_published, updated_at = excluded.updated_at`).bind(
    id, listType, title, JSON.stringify(payload), sortOrder, isPublished,
    String(input?.createdAt || nowIso), nowIso
  );
}

const WORD_STATS_META_KEY = "word_stats";
const WORD_STATS_TTL_MS = 60 * 60 * 1000; // 1 hour self-healing TTL

function buildCacheKey(url, overridePath, overrideParams) {
  const cacheUrl = new URL(url.origin);
  cacheUrl.pathname = (overridePath !== undefined ? overridePath : url.pathname).replace(/\/+$/, "") || "/";
  if (overrideParams) {
    for (const [k, v] of Object.entries(overrideParams)) {
      if (v !== undefined && v !== null && v !== "") cacheUrl.searchParams.set(k, String(v));
    }
  } else {
    url.searchParams.forEach((v, k) => cacheUrl.searchParams.set(k, v));
  }
  cacheUrl.searchParams.sort();
  return new Request(cacheUrl.toString(), { method: "GET" });
}

async function readEdgeCache(cache, cacheKey) {
  if (!cache) return null;
  try {
    const hit = await cache.match(cacheKey);
    if (!hit) return null;
    const headers = new Headers(hit.headers);
    headers.set("X-Cache", "HIT");
    return new Response(hit.body, { status: hit.status, headers });
  } catch {
    return null;
  }
}

function writeEdgeCache(cache, ctx, cacheKey, response) {
  if (!cache || !response) return response;
  const clone = response.clone();
  const putPromise = cache.put(cacheKey, clone).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
  return response;
}

function purgeEdgeUrls(cache, ctx, url, entries) {
  if (!cache || !Array.isArray(entries) || entries.length === 0) return;
  // Keep deletions capped well under Workers Free 50-subrequest limit.
  const tasks = entries.slice(0, 10).map((entry) => {
    const key = buildCacheKey(url, entry.path, entry.params || {});
    return cache.delete(key).catch(() => false);
  });
  const all = Promise.all(tasks).then(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(all);
}

async function computeAndStoreWordStats(db) {
  const [pubRes, allRes] = await Promise.all([
    db.prepare("SELECT first_letter, COUNT(*) as count FROM dictionary_words WHERE is_published = 1 GROUP BY first_letter ORDER BY first_letter ASC").all(),
    db.prepare("SELECT first_letter, COUNT(*) as count FROM dictionary_words GROUP BY first_letter ORDER BY first_letter ASC").all(),
  ]);
  const publishedLetters = {};
  let publishedTotal = 0;
  for (const row of pubRes.results || []) {
    const c = Number(row.count || 0);
    publishedLetters[row.first_letter] = c;
    publishedTotal += c;
  }
  const allLetters = {};
  let allTotal = 0;
  for (const row of allRes.results || []) {
    const c = Number(row.count || 0);
    allLetters[row.first_letter] = c;
    allTotal += c;
  }
  const stats = {
    publishedTotal,
    publishedLetters,
    allTotal,
    allLetters,
    updatedAt: new Date().toISOString(),
  };
  await db.prepare(
    "INSERT INTO english_meta (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
  ).bind(WORD_STATS_META_KEY, JSON.stringify(stats), stats.updatedAt).run().catch(() => {});
  return stats;
}

async function getWordStats(db, includeDrafts, forceRefresh = false) {
  if (!forceRefresh) {
    try {
      const row = await db.prepare("SELECT value, updated_at FROM english_meta WHERE key = ? LIMIT 1").bind(WORD_STATS_META_KEY).first();
      const parsed = row ? safeParseJson(row.value, null) : null;
      const ageMs = parsed?.updatedAt ? Date.now() - Date.parse(parsed.updatedAt) : Infinity;
      if (
        parsed &&
        typeof parsed.publishedTotal === "number" &&
        typeof parsed.allTotal === "number" &&
        parsed.publishedLetters &&
        parsed.allLetters &&
        Number.isFinite(ageMs) &&
        ageMs >= 0 &&
        ageMs < WORD_STATS_TTL_MS
      ) {
        return {
          total: includeDrafts ? parsed.allTotal : parsed.publishedTotal,
          letterCounts: includeDrafts ? parsed.allLetters : parsed.publishedLetters,
        };
      }
    } catch {
      // Fall through to live computation
    }
  }
  const stats = await computeAndStoreWordStats(db);
  return {
    total: includeDrafts ? stats.allTotal : stats.publishedTotal,
    letterCounts: includeDrafts ? stats.allLetters : stats.publishedLetters,
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();
    if (method === "OPTIONS") return new Response(null, { status: 204, headers: PUBLIC_CORS });

    const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
    const hasAuthHeader = Boolean(request.headers.get("Authorization"));

    try {
      if (method === "GET" && (path === "/" || path === "/health")) {
        const noCache = url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !noCache ? buildCacheKey(url, "/health", {}) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const [wordStats, pc, qc, lc] = await Promise.all([
          getWordStats(env.DB, false, noCache),
          env.DB.prepare("SELECT COUNT(*) as c FROM editorial_passages WHERE is_published = 1").first(),
          env.DB.prepare("SELECT COUNT(*) as c FROM english_questions WHERE is_published = 1").first(),
          env.DB.prepare("SELECT COUNT(*) as c FROM english_lists WHERE is_published = 1").first(),
        ]);
        const res = json({
          ok: true, service: "ssczone-english-api", database: "cloudflare-d1",
          publishedWords: wordStats.total, publishedPassages: Number(pc?.c || 0),
          publishedQuestions: Number(qc?.c || 0), publishedLists: Number(lc?.c || 0),
        }, 200, {
          ...PUBLIC_CORS,
          "Cache-Control": noCache ? "no-store" : "public, max-age=15, s-maxage=60, stale-while-revalidate=120",
          "X-Cache": "MISS",
        });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, res) : res;
      }

      if (method === "GET" && path === "/config") {
        const noCache = url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !noCache ? buildCacheKey(url, "/config", {}) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const row = await env.DB.prepare("SELECT value, updated_at FROM english_meta WHERE key = 'studio_config' LIMIT 1").first();
        const res = json(
          { ok: true, config: row ? safeParseJson(row.value, null) : null, updatedAt: row?.updated_at || null },
          200,
          { ...PUBLIC_CORS, "Cache-Control": noCache ? "no-store" : "public, max-age=60, s-maxage=300, stale-while-revalidate=600", "X-Cache": "MISS" }
        );
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, res) : res;
      }

      if (method === "GET" && path === "/studio") {
        const authed = isAdmin(request, env);
        const wordsLimit = Math.max(1, Math.min(200, parseInt(url.searchParams.get("limit") || "60", 10) || 60));
        const noCache = url.searchParams.get("nocache") === "1" || authed || hasAuthHeader;
        const cacheKey = !noCache ? buildCacheKey(url, "/studio", { limit: wordsLimit }) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const [wordsRes, passagesRes, wordStats, totalPassagesRow, configRow, questionsRes, listsRes] = await Promise.all([
          env.DB.prepare("SELECT * FROM dictionary_words WHERE is_published = 1 ORDER BY day_group ASC, updated_at DESC LIMIT ?").bind(wordsLimit).all(),
          env.DB.prepare("SELECT * FROM editorial_passages WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 50").all(),
          getWordStats(env.DB, false, noCache),
          env.DB.prepare("SELECT COUNT(*) as c FROM editorial_passages WHERE is_published = 1").first(),
          env.DB.prepare("SELECT value FROM english_meta WHERE key = 'studio_config' LIMIT 1").first(),
          env.DB.prepare("SELECT * FROM english_questions WHERE is_published = 1 ORDER BY created_at DESC LIMIT 100").all(),
          env.DB.prepare("SELECT * FROM english_lists WHERE is_published = 1 ORDER BY sort_order ASC, title ASC LIMIT 500").all(),
        ]);
        const lists = { idioms: [], ows: [], phrasal: [], pairs: [], rules: [] };
        for (const r of listsRes.results || []) {
          if (lists[r.list_type]) lists[r.list_type].push(rowToListItem(r));
        }
        const res = json({
          ok: true,
          words: (wordsRes.results || []).map(rowToWord),
          passages: (passagesRes.results || []).map(rowToPassage),
          totalWords: wordStats.total,
          totalPassages: Number(totalPassagesRow?.c || 0),
          letterCounts: wordStats.letterCounts,
          config: configRow ? safeParseJson(configRow.value, null) : null,
          customQuestions: (questionsRes.results || []).map(rowToQuestion),
          lists,
        }, 200, { ...PUBLIC_CORS, "Cache-Control": noCache ? "no-store" : "public, max-age=30, s-maxage=300, stale-while-revalidate=600", "X-Cache": "MISS" });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, res) : res;
      }

      if (method === "GET" && path === "/words") {
        const includeDrafts = url.searchParams.get("includeDrafts") === "1" && isAdmin(request, env);
        const letterRaw = (url.searchParams.get("letter") || "").trim().toUpperCase();
        const validLetter = letterRaw && letterRaw !== "ALL" && (/^[A-Z]$/.test(letterRaw) || letterRaw === "#") ? letterRaw : "";
        const categoryRaw = (url.searchParams.get("category") || "").trim().toLowerCase();
        const validCategory = categoryRaw && categoryRaw !== "all" ? categoryRaw : "";
        const q = (url.searchParams.get("q") || "").trim().toLowerCase();
        const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get("limit") || "48", 10) || 48));
        const offset = (page - 1) * limit;
        const bypassCache = includeDrafts || Boolean(q) || url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache
          ? buildCacheKey(url, "/words", { letter: validLetter, category: validCategory, page, limit })
          : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const clauses = [];
        const binds = [];
        if (!includeDrafts) clauses.push("is_published = 1");
        if (validLetter) { clauses.push("first_letter = ?"); binds.push(validLetter); }
        if (validCategory) { clauses.push("category = ?"); binds.push(validCategory); }
        if (q) {
          const like = "%" + q + "%";
          clauses.push("(lower(word) LIKE ? OR lower(hindi_meaning) LIKE ? OR lower(definition) LIKE ? OR lower(synonyms_json) LIKE ?)");
          binds.push(like, like, like, like);
        }
        const whereSql = clauses.length > 0 ? "WHERE " + clauses.join(" AND ") : "";
        const needsExactCount = Boolean(q || validCategory);
        const [countRow, listRes, wordStats] = await Promise.all([
          needsExactCount
            ? env.DB.prepare("SELECT COUNT(*) as c FROM dictionary_words " + whereSql).bind(...binds).first()
            : Promise.resolve(null),
          env.DB.prepare("SELECT * FROM dictionary_words " + whereSql + " ORDER BY word COLLATE NOCASE ASC LIMIT ? OFFSET ?").bind(...binds, limit, offset).all(),
          getWordStats(env.DB, includeDrafts, false),
        ]);
        const total = needsExactCount
          ? Number(countRow?.c || 0)
          : validLetter
            ? Number(wordStats.letterCounts[validLetter] || 0)
            : wordStats.total;
        const res = json(
          { ok: true, items: (listRes.results || []).map(rowToWord), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), letterCounts: wordStats.letterCounts },
          200,
          { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=60, s-maxage=600, stale-while-revalidate=3600", "X-Cache": "MISS" }
        );
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, res) : res;
      }

      if (method === "GET" && path.startsWith("/words/")) {
        const slug = decodeURIComponent(path.slice("/words/".length)).toLowerCase().trim();
        if (!slug) return json({ error: "Missing word slug" }, 400, PUBLIC_CORS);
        const includeDrafts = url.searchParams.get("includeDrafts") === "1" && isAdmin(request, env);
        const bypassCache = includeDrafts || url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache ? buildCacheKey(url, `/words/${encodeURIComponent(slug)}`, {}) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        // Query by UNIQUE(slug) only so SQLite never chooses an is_published index scan.
        const row = await env.DB.prepare("SELECT * FROM dictionary_words WHERE slug = ? LIMIT 1").bind(slug).first();
        const isPub = row && (row.is_published === 1 || row.is_published === true);
        if (!row || (!includeDrafts && !isPub)) {
          const notFoundRes = json({ error: "Word not found" }, 404, {
            ...PUBLIC_CORS,
            "Cache-Control": bypassCache ? "no-store" : "public, max-age=30, s-maxage=60",
            "X-Cache": "MISS",
          });
          return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, notFoundRes) : notFoundRes;
        }
        const wordObj = rowToWord(row);
        const wordLower = String(wordObj.word || "").toLowerCase();
        const candidateSlugs = Array.from(new Set([...(wordObj.synonyms || []), ...(wordObj.antonyms || [])].map(slugify).filter(Boolean))).slice(0, 16);
        const linkedPromise = candidateSlugs.length > 0
          ? env.DB.prepare(
              "SELECT slug, is_published FROM dictionary_words WHERE slug IN (" + candidateSlugs.map(() => "?").join(",") + ")"
            ).bind(...candidateSlugs).all()
          : Promise.resolve({ results: [] });

        const [prevRow, nextRow, relatedLetterRes, linkedRes] = await Promise.all([
          // Uses covering index idx_dict_pub_word_lower (1 row read instead of ~1,565).
          env.DB.prepare("SELECT slug, word FROM dictionary_words WHERE is_published = 1 AND lower(word) < ? ORDER BY lower(word) DESC LIMIT 1").bind(wordLower).first(),
          env.DB.prepare("SELECT slug, word FROM dictionary_words WHERE is_published = 1 AND lower(word) > ? ORDER BY lower(word) ASC LIMIT 1").bind(wordLower).first(),
          // Uses idx_dict_pub_letter_day (8 rows read instead of 61+).
          env.DB.prepare("SELECT slug, word, hindi_meaning, pos FROM dictionary_words WHERE is_published = 1 AND first_letter = ? AND slug != ? ORDER BY day_group ASC, word ASC LIMIT 8").bind(wordObj.firstLetter, wordObj.slug).all(),
          linkedPromise,
        ]);

        let relatedRows = relatedLetterRes.results || [];
        if (relatedRows.length < 8 && wordObj.category) {
          const need = 8 - relatedRows.length;
          const excludeSlugs = new Set([wordObj.slug, ...relatedRows.map((r) => r.slug)]);
          const catRes = await env.DB.prepare(
            "SELECT slug, word, hindi_meaning, pos FROM dictionary_words WHERE is_published = 1 AND category = ? AND slug != ? ORDER BY day_group ASC, word ASC LIMIT ?"
          ).bind(wordObj.category, wordObj.slug, need + excludeSlugs.size).all();
          for (const r of catRes.results || []) {
            if (!excludeSlugs.has(r.slug)) {
              relatedRows.push(r);
              excludeSlugs.add(r.slug);
              if (relatedRows.length >= 8) break;
            }
          }
        }

        const linkedSlugs = (linkedRes.results || [])
          .filter((r) => r.is_published === 1 || r.is_published === true)
          .map((r) => r.slug);

        const res = json({
          ok: true,
          word: wordObj,
          prevWord: prevRow ? { slug: prevRow.slug, word: prevRow.word } : null,
          nextWord: nextRow ? { slug: nextRow.slug, word: nextRow.word } : null,
          related: relatedRows.map((r) => ({ slug: r.slug, word: r.word, hindiMeaning: r.hindi_meaning, pos: r.pos })),
          linkedSlugs,
        }, 200, { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400", "X-Cache": "MISS" });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, res) : res;
      }

      if (method === "GET" && path === "/sitemap-slugs") {
        const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);
        const limit = Math.max(1, Math.min(5000, parseInt(url.searchParams.get("limit") || "1000", 10) || 1000));
        const bypassCache = url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache ? buildCacheKey(url, "/sitemap-slugs", { offset, limit }) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const [wordStats, res] = await Promise.all([
          getWordStats(env.DB, false, false),
          env.DB.prepare("SELECT slug, updated_at FROM dictionary_words WHERE is_published = 1 ORDER BY slug ASC LIMIT ? OFFSET ?").bind(limit, offset).all(),
        ]);
        const total = wordStats.total;
        const slugs = (res.results || []).map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
        const out = json(
          { ok: true, slugs, total, offset, limit, hasMore: offset + slugs.length < total },
          200,
          { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600", "X-Cache": "MISS" }
        );
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, out) : out;
      }

      if (method === "GET" && path === "/passages") {
        const includeDrafts = url.searchParams.get("includeDrafts") === "1" && isAdmin(request, env);
        const bypassCache = includeDrafts || url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache ? buildCacheKey(url, "/passages", {}) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const sql = includeDrafts
          ? "SELECT * FROM editorial_passages ORDER BY sort_order ASC, created_at DESC LIMIT 100"
          : "SELECT * FROM editorial_passages WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 100";
        const dbRes = await env.DB.prepare(sql).all();
        const items = (dbRes.results || []).map(rowToPassage);
        const out = json({ ok: true, items, total: items.length }, 200, { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=60, s-maxage=300, stale-while-revalidate=600", "X-Cache": "MISS" });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, out) : out;
      }

      if (method === "GET" && path === "/questions") {
        const includeDrafts = url.searchParams.get("includeDrafts") === "1" && isAdmin(request, env);
        const bypassCache = includeDrafts || url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache ? buildCacheKey(url, "/questions", {}) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const sql = includeDrafts
          ? "SELECT * FROM english_questions ORDER BY created_at DESC LIMIT 300"
          : "SELECT * FROM english_questions WHERE is_published = 1 ORDER BY created_at DESC LIMIT 100";
        const dbRes = await env.DB.prepare(sql).all();
        const items = (dbRes.results || []).map(rowToQuestion);
        const out = json({ ok: true, items, total: items.length }, 200, { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=60, s-maxage=300, stale-while-revalidate=600", "X-Cache": "MISS" });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, out) : out;
      }

      if (method === "GET" && path === "/lists") {
        const includeDrafts = url.searchParams.get("includeDrafts") === "1" && isAdmin(request, env);
        const typeRaw = (url.searchParams.get("type") || "").trim().toLowerCase();
        const validType = typeRaw && VALID_LIST_TYPES.has(typeRaw) ? typeRaw : "";
        const bypassCache = includeDrafts || url.searchParams.get("nocache") === "1" || hasAuthHeader;
        const cacheKey = !bypassCache ? buildCacheKey(url, "/lists", { type: validType }) : null;
        if (cacheKey) {
          const hit = await readEdgeCache(cache, cacheKey);
          if (hit) return hit;
        }
        const clauses = [];
        const binds = [];
        if (!includeDrafts) clauses.push("is_published = 1");
        if (validType) { clauses.push("list_type = ?"); binds.push(validType); }
        const whereSql = clauses.length > 0 ? "WHERE " + clauses.join(" AND ") : "";
        const dbRes = await env.DB.prepare(`SELECT * FROM english_lists ${whereSql} ORDER BY sort_order ASC, title ASC LIMIT 500`).bind(...binds).all();
        const items = (dbRes.results || []).map(rowToListItem);
        const out = json({ ok: true, items, total: items.length }, 200, { ...PUBLIC_CORS, "Cache-Control": bypassCache ? "no-store" : "public, max-age=60, s-maxage=300, stale-while-revalidate=600", "X-Cache": "MISS" });
        return cacheKey ? writeEdgeCache(cache, ctx, cacheKey, out) : out;
      }

      // ─────────── ADMIN PROTECTED ENDPOINTS ───────────
      if (path.startsWith("/admin/")) {
        if (!isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
        const nowIso = new Date().toISOString();

        if (method === "POST" && path === "/admin/recompute-stats") {
          const stats = await computeAndStoreWordStats(env.DB);
          purgeEdgeUrls(cache, ctx, url, [{ path: "/health" }, { path: "/studio", params: { limit: 60 } }, { path: "/words", params: { page: 1, limit: 48 } }, { path: "/sitemap-slugs", params: { offset: 0, limit: 1000 } }]);
          return json({ ok: true, stats });
        }

        if (method === "POST" && path === "/admin/config") {
          const body = await request.json();
          const cfg = { ...(body?.config || body), updatedAt: nowIso };
          await env.DB.prepare(
            "INSERT INTO english_meta (key, value, updated_at) VALUES ('studio_config', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
          ).bind(JSON.stringify(cfg), nowIso).run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/config" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true, config: cfg, updatedAt: nowIso });
        }

        if (method === "POST" && path === "/admin/words/bulk") {
          const body = await request.json();
          const words = Array.isArray(body?.words) ? body.words : [];
          if (words.length === 0) return json({ error: "No words provided" }, 400);
          if (words.length > 250) return json({ error: "Max 250 words per batch" }, 400);
          const stmts = [];
          let skipped = 0;
          for (const w of words) { const stmt = buildWordUpsertStmt(env.DB, w, nowIso); if (stmt) stmts.push(stmt); else skipped++; }
          if (stmts.length > 0) {
            await env.DB.batch(stmts);
            await computeAndStoreWordStats(env.DB).catch(() => {});
            purgeEdgeUrls(cache, ctx, url, [
              { path: "/health" },
              { path: "/studio", params: { limit: 60 } },
              { path: "/words", params: { page: 1, limit: 48 } },
              { path: "/sitemap-slugs", params: { offset: 0, limit: 1000 } },
            ]);
          }
          return json({ ok: true, upserted: stmts.length, skipped });
        }

        if (method === "POST" && path === "/admin/words") {
          const body = await request.json();
          const stmt = buildWordUpsertStmt(env.DB, body, nowIso);
          if (!stmt) return json({ error: "Invalid word payload (word required)" }, 400);
          const slug = slugify(body.slug || body.word);
          await stmt.run();
          await computeAndStoreWordStats(env.DB).catch(() => {});
          purgeEdgeUrls(cache, ctx, url, [
            { path: `/words/${encodeURIComponent(slug)}` },
            { path: "/health" },
            { path: "/studio", params: { limit: 60 } },
            { path: "/words", params: { page: 1, limit: 48 } },
            { path: "/sitemap-slugs", params: { offset: 0, limit: 1000 } },
          ]);
          return json({ ok: true, slug });
        }

        if (method === "DELETE" && path.startsWith("/admin/words/")) {
          const slug = decodeURIComponent(path.slice("/admin/words/".length)).toLowerCase().trim();
          const res = await env.DB.prepare("DELETE FROM dictionary_words WHERE slug = ?").bind(slug).run();
          if (Number(res.meta?.changes || 0) > 0) {
            await computeAndStoreWordStats(env.DB).catch(() => {});
          }
          purgeEdgeUrls(cache, ctx, url, [
            { path: `/words/${encodeURIComponent(slug)}` },
            { path: "/health" },
            { path: "/studio", params: { limit: 60 } },
            { path: "/words", params: { page: 1, limit: 48 } },
            { path: "/sitemap-slugs", params: { offset: 0, limit: 1000 } },
          ]);
          return json({ ok: true, deleted: Number(res.meta?.changes || 0), slug });
        }

        if (method === "POST" && path === "/admin/passages/bulk") {
          const body = await request.json();
          const passages = Array.isArray(body?.passages) ? body.passages : [];
          if (passages.length === 0 || passages.length > 100) return json({ error: "Provide 1–100 passages" }, 400);
          const stmts = [];
          let skipped = 0;
          for (const p of passages) { const stmt = buildPassageUpsertStmt(env.DB, p, nowIso); if (stmt) stmts.push(stmt); else skipped++; }
          if (stmts.length > 0) {
            await env.DB.batch(stmts);
            purgeEdgeUrls(cache, ctx, url, [{ path: "/passages" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          }
          return json({ ok: true, upserted: stmts.length, skipped });
        }

        if (method === "POST" && path === "/admin/passages") {
          const body = await request.json();
          const stmt = buildPassageUpsertStmt(env.DB, body, nowIso);
          if (!stmt) return json({ error: "Invalid passage payload" }, 400);
          await stmt.run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/passages" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true, id: String(body.id || "ed-" + slugify(body.title).slice(0, 48)) });
        }

        if (method === "DELETE" && path.startsWith("/admin/passages/")) {
          const id = decodeURIComponent(path.slice("/admin/passages/".length)).trim();
          const res = await env.DB.prepare("DELETE FROM editorial_passages WHERE id = ?").bind(id).run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/passages" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true, deleted: Number(res.meta?.changes || 0), id });
        }

        if (method === "POST" && path === "/admin/questions/bulk") {
          const body = await request.json();
          const questions = Array.isArray(body?.questions) ? body.questions : [];
          if (questions.length === 0 || questions.length > 200) return json({ error: "Provide 1–200 questions" }, 400);
          const stmts = [];
          let skipped = 0;
          for (const q of questions) { const stmt = buildQuestionUpsertStmt(env.DB, q, nowIso); if (stmt) stmts.push(stmt); else skipped++; }
          if (stmts.length > 0) {
            await env.DB.batch(stmts);
            purgeEdgeUrls(cache, ctx, url, [{ path: "/questions" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          }
          return json({ ok: true, upserted: stmts.length, skipped });
        }

        if (method === "POST" && path === "/admin/questions") {
          const body = await request.json();
          const stmt = buildQuestionUpsertStmt(env.DB, body, nowIso);
          if (!stmt) return json({ error: "Question text and 4 options required" }, 400);
          await stmt.run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/questions" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true });
        }

        if (method === "DELETE" && path.startsWith("/admin/questions/")) {
          const id = decodeURIComponent(path.slice("/admin/questions/".length)).trim();
          const res = await env.DB.prepare("DELETE FROM english_questions WHERE id = ?").bind(id).run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/questions" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true, deleted: Number(res.meta?.changes || 0), id });
        }

        if (method === "POST" && path === "/admin/lists/bulk") {
          const body = await request.json();
          const items = Array.isArray(body?.items) ? body.items : [];
          if (items.length === 0 || items.length > 250) return json({ error: "Provide 1–250 list items" }, 400);
          const stmts = [];
          let skipped = 0;
          for (const it of items) { const stmt = buildListUpsertStmt(env.DB, it, nowIso); if (stmt) stmts.push(stmt); else skipped++; }
          if (stmts.length > 0) {
            await env.DB.batch(stmts);
            purgeEdgeUrls(cache, ctx, url, [{ path: "/lists" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          }
          return json({ ok: true, upserted: stmts.length, skipped });
        }

        if (method === "POST" && path === "/admin/lists") {
          const body = await request.json();
          const stmt = buildListUpsertStmt(env.DB, body, nowIso);
          if (!stmt) return json({ error: "Valid listType and payload required" }, 400);
          await stmt.run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/lists" }, { path: "/lists", params: { type: String(body.listType || "").trim().toLowerCase() } }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true });
        }

        if (method === "DELETE" && path.startsWith("/admin/lists/")) {
          const id = decodeURIComponent(path.slice("/admin/lists/".length)).trim();
          const res = await env.DB.prepare("DELETE FROM english_lists WHERE id = ?").bind(id).run();
          purgeEdgeUrls(cache, ctx, url, [{ path: "/lists" }, { path: "/health" }, { path: "/studio", params: { limit: 60 } }]);
          return json({ ok: true, deleted: Number(res.meta?.changes || 0), id });
        }
      }

      return json({ error: "Not Found", path }, 404, PUBLIC_CORS);
    } catch (err) {
      return json({ error: err?.message || "Internal Worker Error" }, 500, PUBLIC_CORS);
    }
  },
};
