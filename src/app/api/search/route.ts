import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  fetchDictionaryWordsFromCF,
  fetchEnglishStudioFromCF,
} from "@/lib/english-cf-client";
import {
  CONFUSING_PAIRS_LIST,
  GRAMMAR_RULES_DAILY,
  IDIOMS_LIST,
  OWS_LIST,
  PHRASAL_VERBS_LIST,
  getWordSlug,
} from "@/lib/english-studio-data";
import { getVocabItemsAsync } from "@/lib/vocab-store";
import { getSubjectNotesAsync } from "@/lib/subject-notes-store";
import { getCaCardsAsync } from "@/lib/current-affairs-store";
import { getDailyQuizzesAsync } from "@/lib/daily-quiz-store";
import { getBooksAsync } from "@/lib/books-store";
import { getCandidateToolsAsync } from "@/lib/candidate-tools-store";
import { getPaperSlug } from "@/lib/paper-slugs";
import { getQuestionCanonicalPath } from "@/lib/question-seo";

export const dynamic = "force-dynamic";

export type GlobalSearchKind =
  | "dictionary"
  | "vocab"
  | "paper"
  | "topic"
  | "exam"
  | "question"
  | "note"
  | "ca"
  | "blog"
  | "quiz"
  | "book"
  | "tool"
  | "shortcut";

export interface GlobalSearchResult {
  id: string;
  kind: GlobalSearchKind;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  score: number;
  payload?: Record<string, unknown>;
}

const VALID_TYPES = new Set<GlobalSearchKind>([
  "dictionary",
  "vocab",
  "paper",
  "topic",
  "exam",
  "question",
  "note",
  "ca",
  "blog",
  "quiz",
  "book",
  "tool",
  "shortcut",
]);

function stripHtml(text: string): string {
  return String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function escapeIlike(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

function scoreMatch(query: string, tokens: string[], primary: string, secondary = ""): number {
  const p = String(primary || "").toLowerCase();
  const s = String(secondary || "").toLowerCase();
  if (!p && !s) return 0;
  if (p === query) return 110;
  if (p.startsWith(query)) return 92;
  if (p.includes(query)) return 76;
  if (tokens.length > 1 && tokens.every((tk) => p.includes(tk) || s.includes(tk))) return 60;
  if (s.includes(query)) return 44;
  if (tokens.length > 1 && tokens.some((tk) => tk.length >= 3 && p.includes(tk))) return 30;
  return 0;
}

const HUB_SHORTCUTS: Array<{
  id: string;
  title: string;
  subtitle: string;
  href: string;
  keys: string;
  badge: string;
  appRoute?: string;
  appParams?: Record<string, unknown>;
}> = [
  {
    id: "sc-english",
    title: "SSCZone English Studio",
    subtitle: "Words, idioms, OWS, editorial RC, quiz & grammar guides",
    href: "/english",
    keys: "english studio grammar rc editorial passage reading comprehension",
    badge: "ENGLISH",
    appRoute: "Vocab",
  },
  {
    id: "sc-vocab",
    title: "Daily Vocab Hub",
    subtitle: "Daily illustrated words, idioms, OWS, syn/ant & flashcards",
    href: "/vocab",
    keys: "vocab vocabulary daily words flashcards synonyms antonyms idioms ows",
    badge: "VOCAB",
    appRoute: "Vocab",
  },
  {
    id: "sc-vocab-quiz",
    title: "Daily Vocab & Editorial RC Quiz",
    subtitle: "20-question daily passage + grammar & vocabulary sets",
    href: "/vocab/quiz",
    keys: "vocab quiz editorial rc passage reading comprehension english test",
    badge: "QUIZ",
    appRoute: "Vocab",
  },
  {
    id: "sc-dictionary",
    title: "A–Z English–Hindi Dictionary",
    subtitle: "Search exam words with Hindi meaning, audio, tricks & synonyms",
    href: "/english/dictionary",
    keys: "dictionary meaning hindi shabdkosh a-z words antonym synonym",
    badge: "DICTIONARY",
    appRoute: "Vocab",
  },
  {
    id: "sc-editorial-rc",
    title: "Editorial & Reading Comprehension",
    subtitle: "Tap-any-word passages with Hindi summary & 5 MCQs",
    href: "/english?section=rc",
    keys: "editorial reading comprehension rc passage cloze",
    badge: "ENGLISH",
  },
  {
    id: "sc-idioms",
    title: "Idioms & Phrases List",
    subtitle: "High-frequency SSC idioms with Hindi meanings & examples",
    href: "/english?list=idioms",
    keys: "idioms phrases muhavare english list",
    badge: "ENGLISH",
  },
  {
    id: "sc-ows",
    title: "One-Word Substitution (OWS)",
    subtitle: "Root-wise people, -cracy, -cide, phobia & -logy lists",
    href: "/english?list=ows",
    keys: "ows one word substitution cracy cide phobia logy",
    badge: "ENGLISH",
  },
  {
    id: "sc-ca",
    title: "Daily Current Affairs",
    subtitle: "Exam-focused daily news summaries, static GK & CA quiz",
    href: "/current-affairs",
    keys: "current affairs ca news gk static quiz daily",
    badge: "CURRENT AFFAIRS",
    appRoute: "CurrentAffairs",
    appParams: { initialTab: "feed" },
  },
  {
    id: "sc-papers",
    title: "Previous Year Shift Papers (PYQ)",
    subtitle: "Real SSC CGL, CHSL, CPO & MTS shift papers (CBT & PDF)",
    href: "/papers",
    keys: "pyq previous year papers shift cbt pdf mock",
    badge: "HUB",
    appRoute: "PapersTab",
  },
  {
    id: "sc-daily-quiz",
    title: "Daily Free Quiz",
    subtitle: "Fresh subject-wise daily quizzes with solutions",
    href: "/daily-quiz",
    keys: "daily quiz free test practice quant reasoning english ga",
    badge: "QUIZ",
    appRoute: "DailyQuizHub",
  },
  {
    id: "sc-speed-test",
    title: "Speed Test",
    subtitle: "Timed SSC practice with live countdown",
    href: "/speed-test",
    keys: "speed test rapid timer mock practice",
    badge: "PRACTICE",
    appRoute: "SpeedTest",
  },
  {
    id: "sc-mocks",
    title: "Full Mock Test Series",
    subtitle: "Exam-hall mock tests with negative marking",
    href: "/mocks",
    keys: "mock test series full length cbt tier",
    badge: "PRACTICE",
    appRoute: "PapersTab",
  },
  {
    id: "sc-notes",
    title: "Free Subject Notes & PDFs",
    subtitle: "Chapter-wise revision notes & formula sheets",
    href: "/notes",
    keys: "notes pdf formula revision study material subject",
    badge: "NOTES",
    appRoute: "Study",
  },
  {
    id: "sc-ncert",
    title: "NCERT Corner (Class 6–12)",
    subtitle: "NCERT books, chapter summaries & practice MCQs",
    href: "/ncert",
    keys: "ncert books class 6 7 8 9 10 11 12 mcq",
    badge: "NCERT",
  },
  {
    id: "sc-syllabus",
    title: "Syllabus Tracker",
    subtitle: "Track chapter-wise completion & revision count",
    href: "/syllabus",
    keys: "syllabus tracker chapters progress roadmap",
    badge: "TOOL",
    appRoute: "SyllabusTab",
  },
  {
    id: "sc-books",
    title: "Recommended SSC Books",
    subtitle: "Topper-recommended books & free companion notes",
    href: "/books",
    keys: "books reference kiran pinnacle blackbook neetu singh",
    badge: "BOOKS",
  },
  {
    id: "sc-typing",
    title: "Typing Test Practice (DEST)",
    subtitle: "15-min keyboard typing practice with WPM & accuracy",
    href: "/typing",
    keys: "typing dest chsl wpm keyboard test",
    badge: "TOOL",
    appRoute: "ToolsHub",
  },
  {
    id: "sc-resizer",
    title: "Photo & Signature Resizer",
    subtitle: "Resize exam photos & signatures locally (Zero Upload)",
    href: "/toolkit/resizer",
    keys: "photo signature resizer kb jpg gds ssc rrb upsc",
    badge: "TOOL",
    appRoute: "ToolsHub",
  },
  {
    id: "sc-rank",
    title: "Rank Predictor & Marks Calculator",
    subtitle: "Calculate raw score, negative marking & expected rank",
    href: "/toolkit/rank-predictor",
    keys: "rank predictor marks calculator answer key normalization",
    badge: "TOOL",
    appRoute: "ToolsHub",
  },
  {
    id: "sc-age",
    title: "Age & Post Eligibility Calculator",
    subtitle: "Check SSC CGL, CHSL, CPO & MTS age eligibility",
    href: "/toolkit/age-calculator",
    keys: "age calculator eligibility date of birth post",
    badge: "TOOL",
    appRoute: "ToolsHub",
  },
  {
    id: "sc-blog",
    title: "Exam Blogs & Grammar Guides",
    subtitle: "Detailed English grammar guides, strategies & notifications",
    href: "/blog",
    keys: "blog articles grammar guide strategy updates news",
    badge: "GUIDES",
  },
];

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const rawQuery = (sp.get("q") || "").trim();
  const typeParam = (sp.get("type") || "all").trim().toLowerCase();
  const limit = Math.max(5, Math.min(100, parseInt(sp.get("limit") || "60", 10) || 60));

  const emptyCounts: Record<string, number> = {
    all: 0,
    dictionary: 0,
    vocab: 0,
    paper: 0,
    topic: 0,
    exam: 0,
    question: 0,
    note: 0,
    ca: 0,
    blog: 0,
    quiz: 0,
    book: 0,
    tool: 0,
    shortcut: 0,
  };

  if (rawQuery.length < 1) {
    return NextResponse.json(
      { ok: true, query: "", total: 0, counts: emptyCounts, results: [] },
      { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } }
    );
  }

  const q = rawQuery.toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const ilikePattern = `%${escapeIlike(rawQuery)}%`;
  const results: GlobalSearchResult[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: GlobalSearchResult) => {
    const key = `${item.kind}:${item.href}:${item.title.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    results.push(item);
  };

  // 1. Instant Hub Shortcuts
  for (const sc of HUB_SHORTCUTS) {
    const s = scoreMatch(q, tokens, sc.title, `${sc.subtitle} ${sc.keys}`);
    if (s > 0) {
      pushUnique({
        id: sc.id,
        kind: "shortcut",
        title: sc.title,
        subtitle: sc.subtitle,
        badge: sc.badge,
        href: sc.href,
        score: s + 6,
        payload: sc.appRoute
          ? { route: sc.appRoute, params: sc.appParams }
          : undefined,
      });
    }
  }

  // Parallel live queries across ALL SSCZone data sources
  const [
    dictRes,
    studioRes,
    vocabRes,
    examsRes,
    topicsRes,
    papersRes,
    questionsRes,
    blogsRes,
    notesRes,
    caRes,
    quizzesRes,
    booksRes,
    toolsRes,
  ] = await Promise.allSettled([
    fetchDictionaryWordsFromCF({ q: rawQuery, page: 1, limit: 12, includeDrafts: false }),
    fetchEnglishStudioFromCF(300, false),
    getVocabItemsAsync(),
    supabaseAdmin
      .from("exams")
      .select("id, title, slug, description")
      .eq("is_active", true)
      .ilike("title", ilikePattern)
      .limit(6),
    supabaseAdmin
      .from("topics")
      .select("id, title, slug, subjects!inner(title, slug, exams!inner(title, slug))")
      .eq("is_active", true)
      .ilike("title", ilikePattern)
      .limit(12),
    supabaseAdmin
      .from("previous_papers")
      .select("id, exam_id, title, year, total_questions, duration_minutes, test_type, pdf_url, exams(title, slug)")
      .eq("is_active", true)
      .ilike("title", ilikePattern)
      .order("year", { ascending: false })
      .limit(12),
    rawQuery.length >= 2
      ? supabaseAdmin
          .from("questions")
          .select("id, topic_id, question_text, exam_tag, topics(title, slug)")
          .eq("is_active", true)
          .ilike("question_text", ilikePattern)
          .limit(10)
      : Promise.resolve({ data: [] }),
    supabaseAdmin
      .from("blogs")
      .select("slug, title, excerpt")
      .eq("is_published", true)
      .ilike("title", ilikePattern)
      .limit(10),
    getSubjectNotesAsync(true),
    getCaCardsAsync(),
    getDailyQuizzesAsync(),
    getBooksAsync({ active_only: true }),
    getCandidateToolsAsync(),
  ]);

  // 2. Full A–Z Cloudflare D1 Dictionary
  if (dictRes.status === "fulfilled" && Array.isArray(dictRes.value?.items)) {
    for (const w of dictRes.value.items) {
      if (!w?.word) continue;
      const slug = w.slug || getWordSlug(w.word);
      const s = scoreMatch(
        q,
        tokens,
        w.word,
        `${w.hindiMeaning || ""} ${w.definition || ""} ${w.pronunciationHi || ""} ${(w.synonyms || []).join(" ")} ${(w.antonyms || []).join(" ")}`
      );
      pushUnique({
        id: `dict-${slug}`,
        kind: "dictionary",
        title: w.word,
        subtitle: `${w.hindiMeaning || ""}${w.definition ? ` — ${w.definition}` : ""}`.trim(),
        badge: "DICTIONARY",
        href: `/english/dictionary/${slug}`,
        score: Math.max(s, 72) + 8,
        payload: { slug, word: w.word, pos: w.pos, hindiMeaning: w.hindiMeaning },
      });
    }
  }

  // 3. Full Daily Vocab Bank (Words, Idioms, OWS, Syn/Ant)
  if (vocabRes.status === "fulfilled" && Array.isArray(vocabRes.value)) {
    const vocabHits: GlobalSearchResult[] = [];
    for (const v of vocabRes.value) {
      if (!v || v.active === false) continue;
      const s = scoreMatch(
        q,
        tokens,
        v.term,
        `${v.pronunciation_hi || ""} ${v.meaning_en || ""} ${v.meaning_hi || ""} ${(v.synonyms || []).join(" ")} ${(v.antonyms || []).join(" ")} ${v.trick || ""} ${v.category || ""}`
      );
      if (s > 0) {
        const typeLabel =
          v.type === "idiom"
            ? "IDIOM"
            : v.type === "ows"
            ? "ONE WORD"
            : v.type === "syn_ant"
            ? "SYN / ANT"
            : "VOCAB";
        vocabHits.push({
          id: `vocab-${v.id}`,
          kind: "vocab",
          title: v.term,
          subtitle: v.meaning_hi || v.meaning_en || "",
          badge: typeLabel,
          href: `/vocab/${v.type === "idiom" ? "idioms" : v.type === "ows" ? "ows" : v.type === "syn_ant" ? "syn-ant" : "words"}?q=${encodeURIComponent(v.term)}`,
          score: s + 4,
          payload: v as unknown as Record<string, unknown>,
        });
      }
    }
    vocabHits.sort((a, b) => b.score - a.score).slice(0, 12).forEach(pushUnique);
  }

  // 4. English Studio Reference Lists & Editorial Passages
  const cfStudio = studioRes.status === "fulfilled" ? studioRes.value : null;
  const idioms =
    cfStudio?.lists?.idioms?.length
      ? cfStudio.lists.idioms.map((x) => x.payload as { idiom?: string; meaning?: string; hindi?: string }).filter((x) => x?.idiom)
      : IDIOMS_LIST;
  const ows =
    cfStudio?.lists?.ows?.length
      ? cfStudio.lists.ows.map((x) => x.payload as { term?: string; meaning?: string; hindi?: string }).filter((x) => x?.term)
      : OWS_LIST;
  const phrasals =
    cfStudio?.lists?.phrasal?.length
      ? cfStudio.lists.phrasal.map((x) => x.payload as { verb?: string; meaning?: string; hindi?: string }).filter((x) => x?.verb)
      : PHRASAL_VERBS_LIST;
  const pairs =
    cfStudio?.lists?.pairs?.length
      ? cfStudio.lists.pairs.map((x) => x.payload as { wordA?: string; wordB?: string; hindiA?: string; hindiB?: string }).filter((x) => x?.wordA && x?.wordB)
      : CONFUSING_PAIRS_LIST;
  const rules =
    cfStudio?.lists?.rules?.length
      ? cfStudio.lists.rules.map((x) => x.payload as { title?: string; rule?: string; hindiTip?: string }).filter((x) => x?.title)
      : GRAMMAR_RULES_DAILY;

  const listHits: GlobalSearchResult[] = [];
  for (const item of idioms) {
    const title = String(item.idiom || "");
    const s = scoreMatch(q, tokens, title, `${item.meaning || ""} ${item.hindi || ""}`);
    if (s > 0) {
      listHits.push({
        id: `eng-idiom-${title.toLowerCase()}`,
        kind: "vocab",
        title,
        subtitle: `${item.meaning || ""} · ${item.hindi || ""}`,
        badge: "IDIOM",
        href: "/english?list=idioms",
        score: s,
        payload: { term: title },
      });
    }
  }
  for (const item of ows) {
    const title = String(item.term || "");
    const s = scoreMatch(q, tokens, title, `${item.meaning || ""} ${item.hindi || ""}`);
    if (s > 0) {
      listHits.push({
        id: `eng-ows-${title.toLowerCase()}`,
        kind: "vocab",
        title,
        subtitle: `${item.meaning || ""} · ${item.hindi || ""}`,
        badge: "ONE WORD",
        href: "/english?list=ows",
        score: s,
        payload: { term: title },
      });
    }
  }
  for (const item of phrasals) {
    const title = String(item.verb || "");
    const s = scoreMatch(q, tokens, title, `${item.meaning || ""} ${item.hindi || ""}`);
    if (s > 0) {
      listHits.push({
        id: `eng-pv-${title.toLowerCase()}`,
        kind: "vocab",
        title,
        subtitle: `${item.meaning || ""} · ${item.hindi || ""}`,
        badge: "PHRASAL VERB",
        href: "/english?list=phrasal",
        score: s,
        payload: { term: title },
      });
    }
  }
  for (const p of pairs) {
    const title = `${p.wordA} vs ${p.wordB}`;
    const s = scoreMatch(q, tokens, title, `${p.hindiA || ""} ${p.hindiB || ""}`);
    if (s > 0) {
      listHits.push({
        id: `eng-pair-${title.toLowerCase()}`,
        kind: "vocab",
        title,
        subtitle: `${p.hindiA || ""} | ${p.hindiB || ""}`,
        badge: "CONFUSING PAIR",
        href: "/english?list=pairs",
        score: s,
        payload: { term: String(p.wordA || "") },
      });
    }
  }
  for (const r of rules) {
    const title = String(r.title || "");
    const s = scoreMatch(q, tokens, title, `${r.rule || ""} ${r.hindiTip || ""}`);
    if (s > 0) {
      listHits.push({
        id: `eng-rule-${title.toLowerCase()}`,
        kind: "blog",
        title,
        subtitle: String(r.hindiTip || r.rule || ""),
        badge: "GRAMMAR RULE",
        href: "/english?list=rules",
        score: s,
      });
    }
  }
  if (Array.isArray(cfStudio?.passages)) {
    for (const p of cfStudio.passages) {
      const s = scoreMatch(q, tokens, p.title, `${p.category || ""} ${p.examFit || ""}`);
      if (s > 0) {
        listHits.push({
          id: `eng-rc-${p.id}`,
          kind: "blog",
          title: p.title,
          subtitle: `${p.category || "Editorial RC"} · ${p.level || ""}`,
          badge: "EDITORIAL RC",
          href: "/english?section=rc",
          score: s,
        });
      }
    }
  }
  listHits.sort((a, b) => b.score - a.score).slice(0, 10).forEach(pushUnique);

  // 5. Exams
  if (examsRes.status === "fulfilled" && Array.isArray(examsRes.value?.data)) {
    for (const ex of examsRes.value.data) {
      const s = scoreMatch(q, tokens, ex.title, ex.description || "");
      pushUnique({
        id: `exam-${ex.id}`,
        kind: "exam",
        title: ex.title,
        subtitle: ex.description || "Target SSC exam question bank & papers",
        badge: "EXAM",
        href: `/exams/${ex.slug}`,
        score: Math.max(s, 65),
        payload: ex as Record<string, unknown>,
      });
    }
  }

  // 6. Topics
  if (topicsRes.status === "fulfilled" && Array.isArray(topicsRes.value?.data)) {
    for (const t of topicsRes.value.data as Array<{
      id: number;
      title: string;
      slug?: string;
      subjects?: { title?: string; slug?: string; exams?: { title?: string; slug?: string } };
    }>) {
      const examTitle = t.subjects?.exams?.title || "SSC";
      const subTitle = t.subjects?.title || "Practice";
      const s = scoreMatch(q, tokens, t.title, `${examTitle} ${subTitle}`);
      pushUnique({
        id: `topic-${t.id}`,
        kind: "topic",
        title: t.title,
        subtitle: `${examTitle} → ${subTitle}`,
        badge: "TOPIC BANK",
        href: `/practice/${t.slug || t.id}`,
        score: Math.max(s, 62),
        payload: {
          id: t.id,
          slug: t.slug,
          title: t.title,
          subjectSlug: t.subjects?.slug || "",
          subjectTitle: subTitle,
          examTitle,
        },
      });
    }
  }

  // 7. Shift Papers (ALL active exams)
  if (papersRes.status === "fulfilled" && Array.isArray(papersRes.value?.data)) {
    for (const p of papersRes.value.data as Array<{
      id: number;
      exam_id: number;
      title: string;
      year: number;
      total_questions?: number;
      duration_minutes?: number;
      test_type?: string;
      pdf_url?: string | null;
      exams?: { title?: string; slug?: string };
    }>) {
      const slug = getPaperSlug(p);
      const s = scoreMatch(q, tokens, p.title, `${p.year || ""} ${p.exams?.title || ""}`);
      pushUnique({
        id: `paper-${p.id}`,
        kind: "paper",
        title: p.title,
        subtitle: `${p.exams?.title || "SSC"} · ${p.year || ""} · ${p.total_questions || 100} Qs`,
        badge: "SHIFT PAPER",
        href: `/papers/${slug}`,
        score: Math.max(s, 66),
        payload: p as unknown as Record<string, unknown>,
      });
    }
  }

  // 8. Live Questions (Question Bank)
  if (questionsRes.status === "fulfilled" && Array.isArray((questionsRes.value as { data?: unknown[] })?.data)) {
    const rows = (questionsRes.value as {
      data: Array<{
        id: number;
        question_text: string;
        exam_tag?: string | null;
        topics?: { title?: string; slug?: string } | null;
      }>;
    }).data;
    for (const row of rows) {
      const clean = stripHtml(row.question_text);
      if (!clean) continue;
      const truncated = clean.length > 140 ? `${clean.slice(0, 140)}…` : clean;
      const s = scoreMatch(q, tokens, clean, `${row.topics?.title || ""} ${row.exam_tag || ""}`);
      pushUnique({
        id: `q-${row.id}`,
        kind: "question",
        title: truncated,
        subtitle: `${row.topics?.title || "Question Bank"}${row.exam_tag ? ` · ${row.exam_tag}` : ""}`,
        badge: "QUESTION",
        href: getQuestionCanonicalPath(row.id, clean),
        score: Math.max(s, 52),
        payload: {
          id: row.id,
          topicTitle: row.topics?.title || "",
          topicSlug: row.topics?.slug || "",
          href: getQuestionCanonicalPath(row.id, clean),
        },
      });
    }
  }

  // 9. Blogs & Grammar Master Guides
  if (blogsRes.status === "fulfilled" && Array.isArray(blogsRes.value?.data)) {
    for (const b of blogsRes.value.data as Array<{ slug: string; title: string; excerpt?: string | null }>) {
      const s = scoreMatch(q, tokens, b.title, b.excerpt || "");
      pushUnique({
        id: `blog-${b.slug}`,
        kind: "blog",
        title: b.title,
        subtitle: stripHtml(b.excerpt || "Complete SSCZone study guide"),
        badge: b.slug.startsWith("english-") ? "GRAMMAR GUIDE" : "GUIDE / BLOG",
        href: `/blog/${b.slug}`,
        score: Math.max(s, 58),
        payload: { slug: b.slug, title: b.title },
      });
    }
  }

  // 10. Subject Notes & PDFs
  if (notesRes.status === "fulfilled" && Array.isArray(notesRes.value)) {
    notesRes.value
      .map((n) => ({
        n,
        s: scoreMatch(
          q,
          tokens,
          n.title,
          `${n.hindi_title || ""} ${n.topic || ""} ${n.subject_name || ""} ${n.description || ""}`
        ),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .forEach(({ n, s }) => {
        pushUnique({
          id: `note-${n.id}`,
          kind: "note",
          title: n.title,
          subtitle: `${n.subject_name || "Study Note"}${n.page_count ? ` · ${n.page_count} Pages` : ""}`,
          badge: "NOTE / PDF",
          href: `/notes`,
          score: s,
          payload: n as unknown as Record<string, unknown>,
        });
      });
  }

  // 11. Current Affairs (approved only)
  if (caRes.status === "fulfilled" && Array.isArray(caRes.value)) {
    caRes.value
      .filter((c) => c && c.status === "approved")
      .map((c) => ({
        c,
        s: scoreMatch(
          q,
          tokens,
          c.title_en,
          `${c.title_hi || ""} ${c.category || ""} ${c.summary_en || ""} ${c.static_gk_en || ""} ${c.static_gk_hi || ""}`
        ),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .forEach(({ c, s }) => {
        pushUnique({
          id: `ca-${c.id}`,
          kind: "ca",
          title: c.title_en,
          subtitle: `${c.category || "Current Affairs"} · ${c.date || ""}`,
          badge: "CURRENT AFFAIRS",
          href: c.date ? `/current-affairs?date=${encodeURIComponent(c.date)}` : "/current-affairs",
          score: s,
          payload: c as unknown as Record<string, unknown>,
        });
      });
  }

  // 12. Daily Free Quizzes (active & approved)
  if (quizzesRes.status === "fulfilled" && Array.isArray(quizzesRes.value)) {
    quizzesRes.value
      .filter((dq) => dq && dq.is_active !== false && dq.status !== "draft")
      .map((dq) => ({
        dq,
        s: scoreMatch(q, tokens, dq.title, `${dq.subject || ""} ${dq.target_exam || ""} ${dq.date || ""}`),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6)
      .forEach(({ dq, s }) => {
        pushUnique({
          id: `quiz-${dq.id}`,
          kind: "quiz",
          title: dq.title,
          subtitle: `${dq.subject || "Daily Quiz"} · ${dq.total_questions || 15} Qs · ${dq.date || ""}`,
          badge: "DAILY QUIZ",
          href: `/daily-quiz`,
          score: s,
          payload: dq as unknown as Record<string, unknown>,
        });
      });
  }

  // 13. Books
  if (booksRes.status === "fulfilled" && Array.isArray(booksRes.value)) {
    booksRes.value
      .map((bk) => ({
        bk,
        s: scoreMatch(q, tokens, bk.title, `${bk.author || ""} ${bk.subject || ""} ${bk.description || ""}`),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .forEach(({ bk, s }) => {
        pushUnique({
          id: `book-${bk.id}`,
          kind: "book",
          title: bk.title,
          subtitle: `${bk.author || "SSC Reference"}${bk.subject ? ` · ${bk.subject}` : ""}`,
          badge: "BOOK",
          href: `/books`,
          score: s,
          payload: { id: bk.id, title: bk.title, href: "/books" },
        });
      });
  }

  // 14. Candidate Tools
  if (toolsRes.status === "fulfilled" && Array.isArray(toolsRes.value)) {
    toolsRes.value
      .filter((tl) => tl && tl.isActive !== false)
      .map((tl) => ({
        tl,
        s: scoreMatch(q, tokens, tl.title, `${tl.description || ""} ${(tl.features || []).join(" ")}`),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .forEach(({ tl, s }) => {
        pushUnique({
          id: `tool-${tl.id}`,
          kind: "tool",
          title: tl.title,
          subtitle: tl.description || "",
          badge: "TOOL",
          href: tl.href || "/toolkit",
          score: s,
          payload: tl as unknown as Record<string, unknown>,
        });
      });
  }

  results.sort((a, b) => b.score - a.score);

  // Tally counts across ALL matches before filtering by ?type=
  const counts: Record<string, number> = { ...emptyCounts, all: results.length };
  for (const r of results) {
    counts[r.kind] = (counts[r.kind] || 0) + 1;
  }

  const filtered =
    typeParam !== "all" && VALID_TYPES.has(typeParam as GlobalSearchKind)
      ? results.filter((r) => r.kind === typeParam)
      : results;

  return NextResponse.json(
    {
      ok: true,
      query: rawQuery,
      total: filtered.length,
      counts,
      results: filtered.slice(0, limit),
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    }
  );
}
