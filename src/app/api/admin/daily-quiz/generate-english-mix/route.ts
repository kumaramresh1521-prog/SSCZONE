import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getDailyQuizzesAsync,
  upsertDailyQuizAsync,
  type DailyQuiz,
  type DailyQuizQuestion,
} from "@/lib/daily-quiz-store";

export const dynamic = "force-dynamic";

export interface EnglishMixTopicMeta {
  key: string;
  label: string;
  topicIds: number[];
  isPassage?: boolean;
  alwaysRecommended?: boolean;
}

export const ENGLISH_MIX_TOPICS: EnglishMixTopicMeta[] = [
  { key: "rc", label: "Reading Comprehension", topicIds: [266], isPassage: true, alwaysRecommended: true },
  { key: "cloze", label: "Cloze Test", topicIds: [265], isPassage: true },
  { key: "syn_ant", label: "Synonyms & Antonyms", topicIds: [254, 255] },
  { key: "ows", label: "One Word Substitution", topicIds: [257] },
  { key: "spelling", label: "Spelling Error", topicIds: [256] },
  { key: "filler", label: "Filler", topicIds: [259] },
  { key: "common_error", label: "Common Error", topicIds: [260] },
  { key: "sentence_imp", label: "Sentence Improvement", topicIds: [261] },
  { key: "idioms", label: "Idioms & Phrases", topicIds: [258] },
  { key: "voice_narr", label: "Voice & Narration", topicIds: [263, 262] },
  { key: "para_jumble", label: "Para Jumble", topicIds: [264] },
];

const MAX_TOPICS = 6;

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function normalizeAns(v: unknown): "A" | "B" | "C" | "D" {
  const s = String(v || "").trim().toUpperCase();
  if (s === "1" || s === "A") return "A";
  if (s === "2" || s === "B") return "B";
  if (s === "3" || s === "C") return "C";
  if (s === "4" || s === "D") return "D";
  return "A";
}

function cleanInline(s: unknown): string {
  return String(s || "")
    .replace(/<\/?u>/gi, "_")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function formatEnglishQuestionText(raw: unknown, sectionKeyOrLabel: string): string {
  const txt = cleanInline(raw);
  if (!txt) return "";

  // 1) Reading Comprehension: DIRECTIONS: ... PASSAGE: ... QUESTION: ...
  const rcMatch = txt.match(
    /^(?:DIRECTIONS?\s*:\s*[^.]*\.?\s*)?PASSAGE\s*:\s*([\s\S]+?)\s*(?:QUESTION|Q)\s*:\s*([\s\S]+)$/i
  );
  if (rcMatch) {
    return `Read the following passage carefully and answer the questions that follow.\n\nPASSAGE:\n${rcMatch[1].trim()}\n\nQUESTION:\n${rcMatch[2].trim()}`;
  }

  // 2) Cloze Test: Read the following passage ... blank No. (90): Passage: ...
  const clozeMatch = txt.match(
    /^Read the following passage and (?:select|choose) the most appropriate option to fill in blank No\.?\s*\(?(\d+)\)?\s*[:.]?\s*(?:Passage\s*:\s*)?([\s\S]+)$/i
  );
  if (clozeMatch) {
    const blankNo = clozeMatch[1];
    return `Read the following passage and select the most appropriate option to fill in blank No. (${blankNo}):\n\nPASSAGE:\n${clozeMatch[2].trim()}\n\nQUESTION:\nSelect the most appropriate option to fill in blank No. (${blankNo}).`;
  }

  // 3) Strip accidental double-prefix wrappers from source DB
  let body = txt;
  const dblSub = body.match(
    /^Select the most appropriate option to substitute the underlined segment\s*:\s*(Select (?:the option|the word segment) that can substitute[\s\S]+)$/i
  );
  if (dblSub) body = dblSub[1].trim();
  const dblIdiom1 = body.match(
    /^Select the most appropriate meaning of the given idiom\s*:\s*["“]?(Select the most appropriate option to substitute[\s\S]+?)["”]?$/i
  );
  if (dblIdiom1) body = dblIdiom1[1].trim();
  const dblIdiom2 = body.match(
    /^Select the most appropriate meaning of the underlined idiom in the given sentence\s*:\s*(Select the most appropriate idiom for the underlined part in the given sentence[\s\S]+)$/i
  );
  if (dblIdiom2) body = dblIdiom2[1].trim();

  // 4) Clean blank line separating direction/instruction from statement or phrase
  const isSingleChoice = /select the (?:correctly|incorrectly) spelt word|synonym of the word|antonym of the word/i.test(body);
  if (!isSingleChoice) {
    const colonSplit = body.match(
      /^((?:Select|Choose|The following sentence|Identify|Spot|Read the sentence|In the following sentence)[^:\n]{12,180}?):\s+([\s\S]+)$/i
    );
    if (colonSplit) {
      return `${colonSplit[1].trim()}:\n\n${colonSplit[2].trim()}`;
    }
    const dotSplit = body.match(
      /^((?:Select the option that can substitute|Select the word segment that can substitute|Select the most appropriate option to substitute|Select the most appropriate verb \/ verb phrase to fill in the blank|In the following sentence, four words are underlined out of which one word is misspelt\. Identify the INCORRECTLY spelt word)[^.\n]*\.)\s+([\s\S]+)$/i
    );
    if (dotSplit) {
      return `${dotSplit[1].trim()}\n\n${dotSplit[2].trim()}`;
    }
  }

  return body;
}

function cleanText(s: unknown): string {
  return cleanInline(s);
}

function questionFp(text: unknown): string {
  return cleanText(text).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function extractPassageKey(row: any, isCloze: boolean): string {
  const txt = String(row.question_text || "").replace(/\s+/g, " ").trim();
  const exam = String(row.exam_tag || "").trim();
  const m = isCloze
    ? txt.match(/Passage:\s*([\s\S]{0,140})/i)
    : txt.match(/PASSAGE:\s*([\s\S]{0,140})/i);
  const snippet = (m ? m[1] : txt.slice(0, 120)).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
  return `${exam}::${snippet}`;
}

function isCleanRow(row: any): boolean {
  const qt = cleanText(row.question_text);
  const oa = cleanText(row.option_a);
  const ob = cleanText(row.option_b);
  const oc = cleanText(row.option_c);
  const od = cleanText(row.option_d);
  const exp = cleanText(row.explanation);
  if (!qt || qt.length < 12) return false;
  if (/read the sentence carefully and select the most suitable/i.test(qt)) return false;
  if (!oa || !ob || !oc || !od) return false;
  const distinct = new Set([oa.toLowerCase(), ob.toLowerCase(), oc.toLowerCase(), od.toLowerCase()]);
  if (distinct.size < 4) return false;
  if (!exp || exp.length < 5) return false;
  const rawAns = String(row.correct_answer || "").trim().toUpperCase();
  if (!["A", "B", "C", "D", "1", "2", "3", "4"].includes(rawAns)) return false;
  return true;
}

function toQuizQuestion(row: any, sectionLabel: string, idx: number): DailyQuizQuestion {
  return {
    id: `eng_${Date.now()}_${row.id}_${idx}`,
    section_key: "english",
    section_name: sectionLabel,
    question_text: formatEnglishQuestionText(row.question_text, sectionLabel),
    option_a: cleanText(row.option_a),
    option_b: cleanText(row.option_b),
    option_c: cleanText(row.option_c),
    option_d: cleanText(row.option_d),
    correct_answer: normalizeAns(row.correct_answer),
    explanation: cleanText(row.explanation),
    source: row.exam_tag ? String(row.exam_tag).trim() : `SSC English: ${sectionLabel}`,
    source_type: "bank",
  };
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const counts: Array<EnglishMixTopicMeta & { count: number }> = [];
  for (const t of ENGLISH_MIX_TOPICS) {
    const { count } = await supabaseAdmin
      .from("questions")
      .select("*", { count: "exact", head: true })
      .in("topic_id", t.topicIds)
      .eq("is_active", true);
    counts.push({ ...t, count: count || 0 });
  }
  return NextResponse.json({ success: true, maxTopics: MAX_TOPICS, topics: counts });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => ({}));
    const perTopic = Math.min(10, Math.max(1, Number(body?.questionsPerTopic) || 5));
    const excludeUsed = body?.excludeUsed !== false;
    const randomPick = Boolean(body?.randomPick);
    const keepRc = body?.keepRc !== false;

    let selectedKeys: string[] = [];
    if (randomPick) {
      const others = shuffle(ENGLISH_MIX_TOPICS.filter((t) => t.key !== "rc").map((t) => t.key));
      selectedKeys = keepRc ? ["rc", ...others.slice(0, MAX_TOPICS - 1)] : others.slice(0, MAX_TOPICS);
    } else {
      const raw: string[] = Array.isArray(body?.topics) ? body.topics.map((x: unknown) => String(x)) : [];
      const valid = raw.filter((k) => ENGLISH_MIX_TOPICS.some((t) => t.key === k));
      selectedKeys = Array.from(new Set(valid)).slice(0, MAX_TOPICS);
      if (keepRc && !selectedKeys.includes("rc")) {
        selectedKeys = ["rc", ...selectedKeys.slice(0, MAX_TOPICS - 1)];
      }
    }

    if (selectedKeys.length === 0) {
      return NextResponse.json({ error: "Select at least 1 English topic." }, { status: 400 });
    }

    // Track already-used questions across existing Daily Quizzes to prevent repeats
    const existingQuizzes = await getDailyQuizzesAsync();
    const usedTextKeys = new Set<string>();
    if (excludeUsed) {
      for (const qz of existingQuizzes) {
        for (const q of qz.questions || []) {
          const k = questionFp(q.question_text);
          if (k) usedTextKeys.add(k);
        }
      }
    }

    const pickedQuestions: DailyQuizQuestion[] = [];
    const topicBreakdown: Array<{ key: string; label: string; count: number }> = [];

    for (const key of selectedKeys) {
      const meta = ENGLISH_MIX_TOPICS.find((t) => t.key === key);
      if (!meta) continue;

      if (meta.isPassage) {
        // Pull a full contiguous passage block (e.g. 5 Qs from the same passage!)
        const { data: rows } = await supabaseAdmin
          .from("questions")
          .select("id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, exam_tag")
          .eq("topic_id", meta.topicIds[0])
          .eq("is_active", true)
          .order("id", { ascending: true })
          .limit(350);

        const groups = new Map<string, any[]>();
        for (const r of rows || []) {
          if (!isCleanRow(r)) continue;
          const tk = questionFp(r.question_text);
          if (excludeUsed && usedTextKeys.has(tk)) continue;
          const pk = extractPassageKey(r, meta.key === "cloze");
          if (!groups.has(pk)) groups.set(pk, []);
          groups.get(pk)!.push(r);
        }

        const completeGroups = shuffle(
          Array.from(groups.values()).filter((g) => g.length >= perTopic)
        );
        const chosen = (completeGroups[0] || Array.from(groups.values())[0] || []).slice(0, perTopic);
        chosen.sort((a, b) => a.id - b.id);
        chosen.forEach((r, idx) => {
          const tk = questionFp(r.question_text);
          usedTextKeys.add(tk);
          pickedQuestions.push(toQuizQuestion(r, meta.label, idx + 1));
        });
        topicBreakdown.push({ key: meta.key, label: meta.label, count: chosen.length });
      } else if (meta.topicIds.length === 2) {
        // Balanced combo topic (e.g. Syn+Ant or Voice+Narration)
        const qA = Math.ceil(perTopic / 2);
        const qB = perTopic - qA;
        let added = 0;
        for (const [subIdx, tid] of meta.topicIds.entries()) {
          const target = subIdx === 0 ? qA : qB;
          const { data: rows } = await supabaseAdmin
            .from("questions")
            .select("id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, exam_tag")
            .eq("topic_id", tid)
            .eq("is_active", true)
            .limit(180);
          const clean = shuffle((rows || []).filter(isCleanRow));
          let subAdded = 0;
          for (const r of clean) {
            if (subAdded >= target) break;
            const tk = questionFp(r.question_text);
            if (usedTextKeys.has(tk)) continue;
            usedTextKeys.add(tk);
            pickedQuestions.push(toQuizQuestion(r, meta.label, added + 1));
            subAdded++;
            added++;
          }
        }
        topicBreakdown.push({ key: meta.key, label: meta.label, count: added });
      } else {
        const { data: rows } = await supabaseAdmin
          .from("questions")
          .select("id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, exam_tag")
          .eq("topic_id", meta.topicIds[0])
          .eq("is_active", true)
          .limit(200);
        const clean = shuffle((rows || []).filter(isCleanRow));
        let added = 0;
        for (const r of clean) {
          if (added >= perTopic) break;
          const tk = questionFp(r.question_text);
          if (usedTextKeys.has(tk)) continue;
          usedTextKeys.add(tk);
          pickedQuestions.push(toQuizQuestion(r, meta.label, added + 1));
          added++;
        }
        topicBreakdown.push({ key: meta.key, label: meta.label, count: added });
      }
    }

    const answerCounts = { A: 0, B: 0, C: 0, D: 0 };
    pickedQuestions.forEach((q) => {
      answerCounts[q.correct_answer] = (answerCounts[q.correct_answer] || 0) + 1;
    });

    if (body?.save && pickedQuestions.length > 0) {
      const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(body?.date || ""))
        ? String(body.date)
        : new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
      const nowIso = new Date().toISOString();
      const quiz: DailyQuiz = {
        id: `dq_${dateStr.replace(/-/g, "")}_english_${Math.random().toString(36).slice(2, 6)}`,
        title: String(body?.title || `Daily English Practice (${dateStr}): ${selectedKeys.length} Topics`).trim(),
        date: dateStr,
        subject: "English Comprehension",
        subject_key: "english",
        target_exam: String(body?.targetExam || "SSC CGL / CHSL / CPO / MTS 2026").trim(),
        duration_minutes: Math.max(5, Number(body?.durationMinutes) || Math.round(pickedQuestions.length * 0.83)),
        total_questions: pickedQuestions.length,
        is_active: body?.status !== "draft",
        status: body?.status === "draft" ? "draft" : "approved",
        approved_at: body?.status === "draft" ? null : nowIso,
        created_at: nowIso,
        updated_at: nowIso,
        questions: pickedQuestions,
      };
      await upsertDailyQuizAsync(quiz);
      return NextResponse.json({
        success: true,
        saved: true,
        quiz,
        total_count: pickedQuestions.length,
        topics: topicBreakdown,
        answer_key_counts: answerCounts,
        questions: pickedQuestions,
      });
    }

    return NextResponse.json({
      success: true,
      saved: false,
      total_count: pickedQuestions.length,
      topics: topicBreakdown,
      answer_key_counts: answerCounts,
      questions: pickedQuestions,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to generate English topic-mix quiz" },
      { status: 500 }
    );
  }
}
