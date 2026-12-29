import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getQuestionFingerprint } from "@/lib/question-dedup";
import { getQuestionBankPoolCount, pickRandomWindowOffset, getQuestionBankTopicQuestionIds } from "@/lib/question-sampling";
import { matchTopicByTitle } from "@/lib/topic-title-match";

export const dynamic = "force-dynamic";

export interface NormalizedSpeedQuestion {
  id: string;
  originalId: number;
  source: "pyq" | "bank";
  subject: string;
  subjectKey: "quant" | "reasoning" | "english" | "ga";
  topic?: string;
  question_text: string;
  question_text_hi?: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_a_hi?: string | null;
  option_b_hi?: string | null;
  option_c_hi?: string | null;
  option_d_hi?: string | null;
  correct_answer: "A" | "B" | "C" | "D";
  explanation?: string | null;
  explanation_hi?: string | null;
  image_url?: string | null;
  option_a_image_url?: string | null;
  option_b_image_url?: string | null;
  option_c_image_url?: string | null;
  option_d_image_url?: string | null;
  paper_id?: number;
  question_number?: number;
}

// Subject IDs mapping for questions table
const SUBJECT_ID_MAP: Record<"quant" | "reasoning" | "english" | "ga", number[]> = {
  quant: [1, 6, 10],
  english: [2, 7, 11],
  reasoning: [3, 8, 12],
  ga: [4, 9, 13],
};

const SUBJECT_NAMES: Record<"quant" | "reasoning" | "english" | "ga", string> = {
  quant: "Quantitative Aptitude",
  reasoning: "General Intelligence & Reasoning",
  english: "English Comprehension",
  ga: "General Awareness",
};

// Chapter-title -> topic resolution.
// Syllabus links only carry a human title (e.g. "LCM and HCF"). Once a matching
// topic exists in the DB, chapter practice should use its Question Bank instead
// of whole-subject PYQ backfill. Cached so newly added topics appear within
// 5 minutes without any code change.
type TopicTitleRow = { id: number; title: string; subject_id: number };
let topicTitleIndex: { at: number; rows: TopicTitleRow[] } | null = null;

async function getTopicTitleRows(): Promise<TopicTitleRow[]> {
  if (topicTitleIndex && Date.now() - topicTitleIndex.at < 5 * 60 * 1000) {
    return topicTitleIndex.rows;
  }
  const { data, error } = await supabaseAdmin
    .from("topics")
    .select("id, title, subject_id")
    .eq("is_active", true);
  if (error) {
    console.error("Topic title index error:", error);
    return topicTitleIndex?.rows || [];
  }
  topicTitleIndex = { at: Date.now(), rows: (data || []) as TopicTitleRow[] };
  return topicTitleIndex.rows;
}

async function resolveTopicIdByTitle(
  title: string,
  subjectParam: "all" | "quant" | "reasoning" | "english" | "ga"
): Promise<number | undefined> {
  if (!title) return undefined;
  const rows = await getTopicTitleRows();
  if (rows.length === 0) return undefined;

  let candidates = rows;
  if (subjectParam !== "all") {
    const allowed = new Set(SUBJECT_ID_MAP[subjectParam] || []);
    candidates = rows.filter((row) => allowed.has(row.subject_id));
  }

  const coreSubjectId =
    subjectParam === "all" ? null : { quant: 1, reasoning: 3, english: 2, ga: 4 }[subjectParam];
  const coreCandidates =
    coreSubjectId === null ? [] : candidates.filter((row) => row.subject_id === coreSubjectId);

  const match =
    (coreCandidates.length > 0 ? matchTopicByTitle(coreCandidates, title) : null) ||
    matchTopicByTitle(candidates, title) ||
    matchTopicByTitle(rows, title);

  return match?.id;
}

function getTopicSubject(q: any): { topicTitle: string; subjectTitle: string } {
  const topicObj = Array.isArray(q?.topics) ? q?.topics[0] : q?.topics;
  const subjObj = Array.isArray(topicObj?.subjects) ? topicObj?.subjects[0] : topicObj?.subjects;
  return {
    topicTitle: topicObj?.title || "",
    subjectTitle: subjObj?.title || "",
  };
}

// Question number range in PYQs (100 questions per paper)
const PYQ_RANGES: Record<"quant" | "reasoning" | "english" | "ga", { min: number; max: number }> = {
  reasoning: { min: 1, max: 25 },
  ga: { min: 26, max: 50 },
  quant: { min: 51, max: 75 },
  english: { min: 76, max: 100 },
};

function normalizeAnswer(ans: unknown): "A" | "B" | "C" | "D" {
  if (typeof ans !== "string" && typeof ans !== "number") return "A";
  const str = String(ans).trim().toUpperCase();
  if (str === "1" || str === "A") return "A";
  if (str === "2" || str === "B") return "B";
  if (str === "3" || str === "C") return "C";
  if (str === "4" || str === "D") return "D";
  return "A";
}

// Fisher-Yates shuffle with seed variation
function shuffleArray<T>(array: T[], seedNumber: number): T[] {
  const arr = [...array];
  let s = seedNumber;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const rnd = s / 233280;
    const j = Math.floor(rnd * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type ValidPaperCache = { at: number; ids: number[]; map: Map<number, string> };
let validPapersCache: ValidPaperCache | null = null;

async function getValidPapersCached(): Promise<{ validPaperIds: number[]; paperMap: Map<number, string> }> {
  if (validPapersCache && Date.now() - validPapersCache.at < 5 * 60 * 1000 && validPapersCache.ids.length > 0) {
    return { validPaperIds: validPapersCache.ids, paperMap: validPapersCache.map };
  }
  const { data: validPapers } = await supabaseAdmin
    .from("previous_papers")
    .select("id, title")
    .order("id", { ascending: true });

  const paperMap = new Map<number, string>();
  const validPaperIds: number[] = [];
  (validPapers || []).forEach((p: any) => {
    validPaperIds.push(p.id);
    paperMap.set(p.id, p.title);
  });

  if (validPaperIds.length === 0) {
    const { data: distinctPapers } = await supabaseAdmin
      .from("paper_questions")
      .select("paper_id")
      .limit(1000);
    const ids = Array.from(new Set((distinctPapers || []).map((p: any) => p.paper_id)));
    validPaperIds.push(...ids);
  }

  if (validPaperIds.length > 0) {
    validPapersCache = { at: Date.now(), ids: validPaperIds, map: paperMap };
  }
  return { validPaperIds, paperMap };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = (searchParams.get("mode") || "random") as "random" | "subject" | "topic";
    const subjectParam = (searchParams.get("subject") || "all") as "all" | "quant" | "reasoning" | "english" | "ga";
    const topicIdParam = searchParams.get("topicId");
    let topicId = topicIdParam ? parseInt(topicIdParam, 10) : null;
    const requestedCount = Math.min(Math.max(parseInt(searchParams.get("count") || "25", 10), 5), 50);
    const userId = searchParams.get("userId") || "";
    const attemptId = searchParams.get("attemptId") || "";

    // Generate seed for user-based and attempt-based distinct random results
    let seed = Date.now();
    for (let i = 0; i < (userId + attemptId).length; i++) {
      seed = (seed + (userId + attemptId).charCodeAt(i) * 31) % 1000000;
    }

    const allQuestions: NormalizedSpeedQuestion[] = [];
    const seenFingerprints = new Set<string>();

    // Cached 5-min lookup so speed tests skip redundant full-paper metadata fetches
    const { validPaperIds, paperMap } = await getValidPapersCached();

    function normalizeClozeForAllClients(raw: string): string {
      const m = raw.match(
        /^Read the following passage and (?:select|choose) the most appropriate option to fill in blank No\.?\s*\(?(\d+)\)?\s*[:.]?\s*(?:Passage\s*:\s*)?([\s\S]+)$/i
      );
      if (!m) return raw;
      const blankNo = m[1];
      const passage = m[2].trim();
      if (!passage) return raw;
      // Uses Comprehension (...):\n<passage>\n---\n<prompt> so both web and existing installed APKs
      // display BOTH the passage AND the exact blank number without needing an app update.
      return `Comprehension (Cloze Test — Blank ${blankNo}):\n${passage}\n---\nSelect the most appropriate option to fill in blank No. (${blankNo}).`;
    }

    function addQuestion(q: NormalizedSpeedQuestion): boolean {
      const textClean = (q.question_text || "").trim();
      const hasOptA = Boolean((q.option_a || "").trim() || (q.option_a_image_url || "").trim());
      const hasOptB = Boolean((q.option_b || "").trim() || (q.option_b_image_url || "").trim());
      const hasOptC = Boolean((q.option_c || "").trim() || (q.option_c_image_url || "").trim());
      const hasOptD = Boolean((q.option_d || "").trim() || (q.option_d_image_url || "").trim());
      if (!textClean || !hasOptA || !hasOptB || !hasOptC || !hasOptD) {
        return false;
      }
      // Reject corrupted empty-after-markdown-image question stubs ONLY if there's no valid image URL
      const withoutImgTags = textClean.replace(/!\[[^\]]*\]\([^)]+\)/g, "").trim();
      const hasAnyImg =
        Boolean((q.image_url || "").trim()) || /!\[[^\]]*\]\(https?:\/\/[^)]+\)/i.test(textClean);
      if (withoutImgTags.length < 3 && !hasAnyImg) {
        return false;
      }
      const normalizedQ: NormalizedSpeedQuestion = {
        ...q,
        question_text: normalizeClozeForAllClients(textClean),
      };
      const fp = getQuestionFingerprint(normalizedQ);
      if (seenFingerprints.has(fp)) {
        return false;
      }
      seenFingerprints.add(fp);
      allQuestions.push(normalizedQ);
      return true;
    }

    if (mode === "topic") {
      // 1. CHAPTER / TOPIC MODE: Resilient multi-tier question selection
      let topicTitle = (searchParams.get("topicTitle") || "").trim();
      let resolvedSubjectKey: "quant" | "reasoning" | "english" | "ga" =
        subjectParam !== "all" ? subjectParam : "quant";

      // Syllabus chapter links only pass a title. Resolve it to a real topic so
      // the Question Bank is used automatically as soon as that chapter has
      // questions - no manual tagging or code change needed.
      if (!topicId && topicTitle) {
        const resolvedTopicId = await resolveTopicIdByTitle(topicTitle, subjectParam);
        if (resolvedTopicId) topicId = resolvedTopicId;
      }

      // A. Lookup topic details from topics table
      if (topicId) {
        try {
          const { data: topicRec } = await supabaseAdmin
            .from("topics")
            .select("id, title, subject_id, subjects(id, title)")
            .eq("id", topicId)
            .single();

          if (topicRec) {
            if (!topicTitle) topicTitle = topicRec.title?.trim() || "";
            const sObj: any = Array.isArray(topicRec.subjects) ? topicRec.subjects[0] : topicRec.subjects;
            const sTitle = (sObj?.title || "").toLowerCase();
            if (sTitle.includes("math")) resolvedSubjectKey = "quant";
            else if (sTitle.includes("reason")) resolvedSubjectKey = "reasoning";
            else if (sTitle.includes("english")) resolvedSubjectKey = "english";
            else if (sTitle.includes("general") || sTitle.includes("knowledge")) resolvedSubjectKey = "ga";
            else if (subjectParam !== "all") resolvedSubjectKey = subjectParam;
          }
        } catch (tErr) {
          console.warn("Topic lookup warning:", tErr);
        }
      }

      // B. Tier 1: Direct matches from Question Bank by topic_id
      if (topicId) {
        const topicIds = await getQuestionBankTopicQuestionIds(topicId);
        // Shuffle all IDs, then load a generous sample. Final shuffle in this
        // route trims it to the exact test size. This makes every question in
        // the topic equally eligible (no more repeating the first 50 rows).
        const sampleSize = Math.max(requestedCount * 3, 75);
        const sampledIds = shuffleArray(topicIds, seed + 7).slice(0, sampleSize);

        let qbRows: any[] = [];
        if (sampledIds.length > 0) {
          const { data: qbData, error: qbError } = await supabaseAdmin
            .from("questions")
            .select("id, question_text, question_text_hi, option_a, option_b, option_c, option_d, option_a_hi, option_b_hi, option_c_hi, option_d_hi, correct_answer, explanation, explanation_hi, image_url, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url")
            .in("id", sampledIds);
          if (qbError) console.error("Error fetching topic questions:", qbError);
          qbRows = qbData || [];
        }

        if (qbRows && qbRows.length > 0) {
          qbRows.forEach((q: any) => {
            addQuestion({
              id: `bank_${q.id}`,
              originalId: q.id,
              source: "bank",
              subject: SUBJECT_NAMES[resolvedSubjectKey],
              subjectKey: resolvedSubjectKey,
              topic: topicTitle || "Chapter Practice Set",
              question_text: q.question_text || "",
              question_text_hi: q.question_text_hi || null,
              option_a: q.option_a || "",
              option_b: q.option_b || "",
              option_c: q.option_c || "",
              option_d: q.option_d || "",
              option_a_hi: q.option_a_hi || null,
              option_b_hi: q.option_b_hi || null,
              option_c_hi: q.option_c_hi || null,
              option_d_hi: q.option_d_hi || null,
              correct_answer: normalizeAnswer(q.correct_answer),
              explanation: q.explanation || null,
              explanation_hi: q.explanation_hi || null,
              image_url: q.image_url || null,
              option_a_image_url: q.option_a_image_url || null,
              option_b_image_url: q.option_b_image_url || null,
              option_c_image_url: q.option_c_image_url || null,
              option_d_image_url: q.option_d_image_url || null,
            });
          });
        }
      }

      // C. Tier 2: Keyword search across Previous Year Papers (50 Shift Papers) for this Topic
      if (allQuestions.length < requestedCount && topicTitle) {
        const pyqRange = PYQ_RANGES[resolvedSubjectKey] || PYQ_RANGES.quant;
        const keywords = topicTitle
          .replace(/[^a-zA-Z0-9s]/g, " ")
          .split(/\s+/)
          .filter(
            (w) =>
              w.length >= 4 &&
              !["from", "that", "with", "into", "part", "test", "also", "each", "both", "some", "none"].includes(
                w.toLowerCase()
              )
          );

        for (const kw of keywords.slice(0, 3)) {
          if (allQuestions.length >= requestedCount) break;
          const { data: kwPyqs } = await supabaseAdmin
            .from("paper_questions")
            .select("id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation")
            .gte("question_number", pyqRange.min)
            .lte("question_number", pyqRange.max)
            .ilike("question_text", `%${kw}%`)
            .limit(requestedCount - allQuestions.length + 5);

          if (kwPyqs) {
            kwPyqs.forEach((q: any) => {
              const qId = `pyq_${q.id}`;
              addQuestion({
                id: qId,
                originalId: q.id,
                source: "pyq",
                subject: SUBJECT_NAMES[resolvedSubjectKey],
                subjectKey: resolvedSubjectKey,
                topic: topicTitle ? `${topicTitle} (PYQ Shift #${q.paper_id})` : `Shift Paper #${q.paper_id}`,
                question_text: q.question_text || "",
                question_text_hi: null,
                option_a: q.option_a || "",
                option_b: q.option_b || "",
                option_c: q.option_c || "",
                option_d: q.option_d || "",
                correct_answer: normalizeAnswer(q.correct_answer),
                explanation: q.explanation || null,
                paper_id: q.paper_id,
                question_number: q.question_number,
              });
            });
          }
        }
      }

      // D. Tier 3: Seamless Backfill from Shift Papers for that Subject
      if (allQuestions.length < requestedCount) {
        const pyqRange = PYQ_RANGES[resolvedSubjectKey] || PYQ_RANGES.quant;
        const needed = requestedCount - allQuestions.length + 10;
        const pickedPapers = shuffleArray(validPaperIds, seed + 41).slice(0, 5);

        const { data: pyqFill } = await supabaseAdmin
          .from("paper_questions")
          .select("id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation")
          .in("paper_id", pickedPapers)
          .gte("question_number", pyqRange.min)
          .lte("question_number", pyqRange.max)
          .limit(needed);

        (pyqFill || []).forEach((q: any) => {
          const qId = `pyq_${q.id}`;
          addQuestion({
            id: qId,
            originalId: q.id,
            source: "pyq",
            subject: SUBJECT_NAMES[resolvedSubjectKey],
            subjectKey: resolvedSubjectKey,
            topic: topicTitle ? `${topicTitle} & ${SUBJECT_NAMES[resolvedSubjectKey]} Practice Set` : `PYQ Shift Paper #${q.paper_id}`,
            question_text: q.question_text || "",
            question_text_hi: null,
            option_a: q.option_a || "",
            option_b: q.option_b || "",
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            correct_answer: normalizeAnswer(q.correct_answer),
            explanation: q.explanation || null,
            paper_id: q.paper_id,
            question_number: q.question_number,
          });
        });
      }

      // E. Tier 4: For English, also draw from Question Bank if still needed
      if (allQuestions.length < requestedCount && resolvedSubjectKey === "english") {
        const englishSubjectIds = [2, 7, 11];
        // Scope to English subjects only (topics.subject_id in {2,7,11}) so we never
        // mix quant/reasoning/GA questions into an English speed-test backfill.
        const englishWindow = requestedCount - allQuestions.length + 10;
        const englishPoolSize = await getQuestionBankPoolCount({ subjectIds: englishSubjectIds });
        const englishOffset = pickRandomWindowOffset(englishPoolSize, englishWindow);
        const { data: qbFill } = await supabaseAdmin
          .from("questions")
          .select("id, question_text, question_text_hi, option_a, option_b, option_c, option_d, option_a_hi, option_b_hi, option_c_hi, option_d_hi, correct_answer, explanation, explanation_hi, image_url, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, topics!inner(id, subject_id)")
          .in("topics.subject_id", englishSubjectIds)
          .eq("is_active", true)
          .order("id", { ascending: true })
          .range(englishOffset, englishOffset + englishWindow - 1);

        (qbFill || []).forEach((q: any) => {
          const qId = `bank_${q.id}`;
          addQuestion({
            id: qId,
            originalId: q.id,
            source: "bank",
            subject: SUBJECT_NAMES.english,
            subjectKey: "english",
            topic: topicTitle || "English Practice",
            question_text: q.question_text || "",
            question_text_hi: q.question_text_hi || null,
            option_a: q.option_a || "",
            option_b: q.option_b || "",
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            option_a_hi: q.option_a_hi || null,
            option_b_hi: q.option_b_hi || null,
            option_c_hi: q.option_c_hi || null,
            option_d_hi: q.option_d_hi || null,
            correct_answer: normalizeAnswer(q.correct_answer),
            explanation: q.explanation || null,
            explanation_hi: q.explanation_hi || null,
            image_url: q.image_url || null,
            option_a_image_url: q.option_a_image_url || null,
            option_b_image_url: q.option_b_image_url || null,
            option_c_image_url: q.option_c_image_url || null,
            option_d_image_url: q.option_d_image_url || null,
          });
        });
      }
    } else if (mode === "subject" && subjectParam !== "all") {
      // 2. SUBJECT MODE: Balanced blend from BOTH Shift Paper PYQs AND Question Bank
      const pyqRange = PYQ_RANGES[subjectParam] || PYQ_RANGES.quant;
      const targetQbSubjectIds = SUBJECT_ID_MAP[subjectParam] || [1];

      // Dynamic shift papers without hardcoded IDs (auto-includes all future added papers)
      const pickedPapers = shuffleArray(validPaperIds, seed).slice(0, 8);
      const pyqQuota = Math.floor(requestedCount * 0.5); // 50% PYQ
      const qbQuota = requestedCount - pyqQuota;        // 50% Question Bank

      const qbWindow = Math.max(requestedCount * 2, 50);
      const [pyqRes, qbPoolSize] = await Promise.all([
        supabaseAdmin
          .from("paper_questions")
          .select("id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation")
          .in("paper_id", pickedPapers)
          .gte("question_number", pyqRange.min)
          .lte("question_number", pyqRange.max)
          .limit(requestedCount * 2),

        getQuestionBankPoolCount({ subjectIds: targetQbSubjectIds }),
      ]);

      const qbOffset = pickRandomWindowOffset(qbPoolSize, qbWindow);
      const { data: qbRows } = await supabaseAdmin
        .from("questions")
        .select("id, question_text, question_text_hi, option_a, option_b, option_c, option_d, option_a_hi, option_b_hi, option_c_hi, option_d_hi, correct_answer, explanation, explanation_hi, image_url, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, topics!inner(id, title, subject_id)")
        .in("topics.subject_id", targetQbSubjectIds)
        .eq("is_active", true)
        .order("id", { ascending: true })
        .range(qbOffset, qbOffset + qbWindow - 1);

      const shuffledPyqs = shuffleArray(pyqRes.data || [], seed + 17);
      let pyqAdded = 0;
      for (const q of shuffledPyqs) {
        if (pyqAdded >= pyqQuota) break;
        const paperTitle = paperMap.get(q.paper_id) || `Shift Paper #${q.paper_id}`;
        const added = addQuestion({
          id: `pyq_${q.id}`,
          originalId: q.id,
          source: "pyq",
          subject: SUBJECT_NAMES[subjectParam],
          subjectKey: subjectParam,
          topic: `${paperTitle} (Q.${q.question_number})`,
          question_text: q.question_text || "",
          question_text_hi: null,
          option_a: q.option_a || "",
          option_b: q.option_b || "",
          option_c: q.option_c || "",
          option_d: q.option_d || "",
          correct_answer: normalizeAnswer(q.correct_answer),
          explanation: q.explanation || null,
          paper_id: q.paper_id,
          question_number: q.question_number,
        });
        if (added) pyqAdded++;
      }

      const shuffledQb = shuffleArray(qbRows || [], seed + 29);
      let qbAdded = 0;
      for (const q of shuffledQb) {
        if (allQuestions.length >= requestedCount || qbAdded >= qbQuota) break;
        const topicObj: any = Array.isArray(q.topics) ? q.topics[0] : q.topics;
        const added = addQuestion({
          id: `bank_${q.id}`,
          originalId: q.id,
          source: "bank",
          subject: SUBJECT_NAMES[subjectParam],
          subjectKey: subjectParam,
          topic: topicObj?.title || "Topic Question",
          question_text: q.question_text || "",
          question_text_hi: q.question_text_hi || null,
          option_a: q.option_a || "",
          option_b: q.option_b || "",
          option_c: q.option_c || "",
          option_d: q.option_d || "",
          option_a_hi: q.option_a_hi || null,
          option_b_hi: q.option_b_hi || null,
          option_c_hi: q.option_c_hi || null,
          option_d_hi: q.option_d_hi || null,
          correct_answer: normalizeAnswer(q.correct_answer),
          explanation: q.explanation || null,
          explanation_hi: q.explanation_hi || null,
          image_url: q.image_url || null,
          option_a_image_url: q.option_a_image_url || null,
          option_b_image_url: q.option_b_image_url || null,
          option_c_image_url: q.option_c_image_url || null,
          option_d_image_url: q.option_d_image_url || null,
        });
        if (added) qbAdded++;
      }

      // Backfill from remaining PYQs if Question Bank had fewer questions for this subject
      if (allQuestions.length < requestedCount) {
        for (const q of shuffledPyqs) {
          if (allQuestions.length >= requestedCount) break;
          const paperTitle = paperMap.get(q.paper_id) || `Shift Paper #${q.paper_id}`;
          addQuestion({
            id: `pyq_${q.id}`,
            originalId: q.id,
            source: "pyq",
            subject: SUBJECT_NAMES[subjectParam],
            subjectKey: subjectParam,
            topic: `${paperTitle} (Q.${q.question_number})`,
            question_text: q.question_text || "",
            question_text_hi: null,
            option_a: q.option_a || "",
            option_b: q.option_b || "",
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            correct_answer: normalizeAnswer(q.correct_answer),
            explanation: q.explanation || null,
            paper_id: q.paper_id,
            question_number: q.question_number,
          });
        }
      }
    } else {
      // 3. RANDOM / MIXED MODE (DEFAULT): Balanced across ALL 4 SECTIONS
      // Equal weightage: Reasoning (25%), GA (25%), Quant (25%), English (25%)
      // With healthy, dynamic blend from BOTH Shift Paper PYQs AND Question Bank
      const SECTIONS: { key: "reasoning" | "ga" | "quant" | "english"; name: string; min: number; max: number }[] = [
        { key: "reasoning", name: "General Intelligence & Reasoning", min: 1, max: 25 },
        { key: "ga", name: "General Awareness", min: 26, max: 50 },
        { key: "quant", name: "Quantitative Aptitude", min: 51, max: 75 },
        { key: "english", name: "English Comprehension", min: 76, max: 100 },
      ];

      // Count each section's Question Bank pool once so every attempt samples
      // a random window across the whole pool (not just its first N rows).
      const sectionPoolCounts = await Promise.all(
        SECTIONS.map((sec) => getQuestionBankPoolCount({ subjectIds: SUBJECT_ID_MAP[sec.key] || [1] }))
      );

      const basePerSec = Math.floor(requestedCount / 4);
      const remainder = requestedCount % 4;
      const qbWindow = 31;

      // Run all 4 sections' PYQ + Question Bank queries concurrently (cuts 8 sequential DB roundtrips to 1 wave)
      const sectionFetches = await Promise.all(
        SECTIONS.map(async (sec, sIdx) => {
          const targetForSec = basePerSec + (sIdx < remainder ? 1 : 0);
          const pickedPapers = shuffleArray(validPaperIds, seed + sIdx * 97).slice(0, 6);
          const targetQbSubjectIds = SUBJECT_ID_MAP[sec.key] || [1];
          const qbOffset = pickRandomWindowOffset(sectionPoolCounts[sIdx], qbWindow);

          const [pyqRes, qbRes] = await Promise.all([
            supabaseAdmin
              .from("paper_questions")
              .select("id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation")
              .in("paper_id", pickedPapers)
              .gte("question_number", sec.min)
              .lte("question_number", sec.max)
              .limit(targetForSec * 3),
            supabaseAdmin
              .from("questions")
              .select("id, question_text, question_text_hi, option_a, option_b, option_c, option_d, option_a_hi, option_b_hi, option_c_hi, option_d_hi, correct_answer, explanation, explanation_hi, image_url, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, topics!inner(id, title, subject_id)")
              .in("topics.subject_id", targetQbSubjectIds)
              .eq("is_active", true)
              .order("id", { ascending: true })
              .range(qbOffset, qbOffset + qbWindow - 1),
          ]);

          return {
            sec,
            sIdx,
            targetForSec,
            pyqRows: pyqRes.data || [],
            qbRows: qbRes.data || [],
          };
        })
      );

      for (const { sec, sIdx, targetForSec, pyqRows, qbRows } of sectionFetches) {
        const pyqQuota = Math.ceil(targetForSec / 2);
        const qbQuota = targetForSec - pyqQuota;

        let secAdded = 0;
        let pyqAdded = 0;

        const shuffledPyqs = shuffleArray(pyqRows, seed + sIdx * 31);
        for (const q of shuffledPyqs) {
          if (pyqAdded >= pyqQuota) break;
          const paperTitle = paperMap.get(q.paper_id) || `Shift Paper #${q.paper_id}`;
          const added = addQuestion({
            id: `pyq_${q.id}`,
            originalId: q.id,
            source: "pyq",
            subject: sec.name,
            subjectKey: sec.key,
            topic: `${paperTitle} (Q.${q.question_number})`,
            question_text: q.question_text || "",
            question_text_hi: null,
            option_a: q.option_a || "",
            option_b: q.option_b || "",
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            correct_answer: normalizeAnswer(q.correct_answer),
            explanation: q.explanation || null,
            paper_id: q.paper_id,
            question_number: q.question_number,
          });
          if (added) {
            secAdded++;
            pyqAdded++;
          }
        }

        const shuffledQb = shuffleArray(qbRows, seed + sIdx * 53);
        let qbAdded = 0;
        for (const q of shuffledQb) {
          if (secAdded >= targetForSec || qbAdded >= qbQuota) break;
          const topicObj: any = Array.isArray(q.topics) ? q.topics[0] : q.topics;
          const added = addQuestion({
            id: `bank_${q.id}`,
            originalId: q.id,
            source: "bank",
            subject: sec.name,
            subjectKey: sec.key,
            topic: topicObj?.title || "Topic Question",
            question_text: q.question_text || "",
            question_text_hi: q.question_text_hi || null,
            option_a: q.option_a || "",
            option_b: q.option_b || "",
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            option_a_hi: q.option_a_hi || null,
            option_b_hi: q.option_b_hi || null,
            option_c_hi: q.option_c_hi || null,
            option_d_hi: q.option_d_hi || null,
            correct_answer: normalizeAnswer(q.correct_answer),
            explanation: q.explanation || null,
            explanation_hi: q.explanation_hi || null,
            image_url: q.image_url || null,
            option_a_image_url: q.option_a_image_url || null,
            option_b_image_url: q.option_b_image_url || null,
            option_c_image_url: q.option_c_image_url || null,
            option_d_image_url: q.option_d_image_url || null,
          });
          if (added) {
            secAdded++;
            qbAdded++;
          }
        }

        if (secAdded < targetForSec) {
          for (const q of shuffledPyqs) {
            if (secAdded >= targetForSec) break;
            const paperTitle = paperMap.get(q.paper_id) || `Shift Paper #${q.paper_id}`;
            const added = addQuestion({
              id: `pyq_${q.id}`,
              originalId: q.id,
              source: "pyq",
              subject: sec.name,
              subjectKey: sec.key,
              topic: `${paperTitle} (Q.${q.question_number})`,
              question_text: q.question_text || "",
              question_text_hi: null,
              option_a: q.option_a || "",
              option_b: q.option_b || "",
              option_c: q.option_c || "",
              option_d: q.option_d || "",
              correct_answer: normalizeAnswer(q.correct_answer),
              explanation: q.explanation || null,
              paper_id: q.paper_id,
              question_number: q.question_number,
            });
            if (added) secAdded++;
          }
        }
      }
    }

    // Shuffle thoroughly using user/attempt seed (allQuestions is guaranteed valid and deduplicated)
    const shuffled = shuffleArray(allQuestions, seed);

    // Take exactly requestedCount (default 25)
    const finalSet = shuffled.slice(0, requestedCount);

    return NextResponse.json({
      success: true,
      mode,
      subject: subjectParam,
      topicId,
      count: finalSet.length,
      requestedCount,
      questions: finalSet,
      meta: {
        totalPoolFound: allQuestions.length,
        pyqCount: finalSet.filter((q) => q.source === "pyq").length,
        bankCount: finalSet.filter((q) => q.source === "bank").length,
      },
    });
  } catch (error: unknown) {
    console.error("Speed test questions error:", error);
    return NextResponse.json(
      { error: "Failed to generate speed test", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
