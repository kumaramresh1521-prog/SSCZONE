import { NextRequest } from "next/server";
import { User } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export interface BookmarkQuestionPayload {
  question_text: string;
  question_text_hi?: string | null;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  option_a_hi?: string | null;
  option_b_hi?: string | null;
  option_c_hi?: string | null;
  option_d_hi?: string | null;
  correct_answer?: string;
  explanation?: string | null;
  explanation_hi?: string | null;
  image_url?: string | null;
  option_a_image_url?: string | null;
  option_b_image_url?: string | null;
  option_c_image_url?: string | null;
  option_d_image_url?: string | null;
  subject?: string;
  topic?: string;
  source?: string;
  sourceTitle?: string;
}

/**
 * Resolve authenticated Supabase user from either SSR cookies (web)
 * or Bearer token (mobile app / API clients).
 */
export async function getBookmarkRequestUser(req: NextRequest): Promise<User | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data?.user) return data.user;
    }
  }

  try {
    const serverSupabase = await createServerClient();
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();
    return user || null;
  } catch {
    return null;
  }
}

export function isQuestionBankSource(source?: string | null): boolean {
  const s = (source || "").toLowerCase().trim();
  return s !== "pyq" && s !== "daily_quiz" && s !== "daily" && s !== "cbt";
}

/**
 * Ensure we never store a paper_questions ID (PYQ) inside bookmarks.question_id,
 * because paper_questions IDs overlap with public.questions IDs (2002..27106).
 */
export async function resolveVerifiedBankQuestionId(
  questionId: unknown,
  source?: string | null
): Promise<number | null> {
  if (!isQuestionBankSource(source)) return null;
  const numId = Number(questionId);
  if (!Number.isFinite(numId) || numId <= 0 || numId >= 800000) return null;

  const { data: qCheck } = await supabaseAdmin
    .from("questions")
    .select("id")
    .eq("id", numId)
    .maybeSingle();

  return qCheck?.id ?? null;
}

function isMissingColumnOrSchemaErr(err: any): boolean {
  const code = String(err?.code || "");
  const msg = String(err?.message || "").toLowerCase();
  return (
    code === "42703" ||
    code === "23502" ||
    code === "23503" ||
    msg.includes("question_data") ||
    msg.includes("source") ||
    msg.includes("column")
  );
}

/**
 * Save a bookmark row to Supabase without colliding IDs or inserting blank fallback rows.
 */
export async function saveBookmarkForUser(params: {
  userId: string;
  validQuestionId: number | null;
  tag?: string;
  source?: string;
  questionData?: BookmarkQuestionPayload | null;
  createdAt?: string;
  existingNullTextMap?: Map<string, any>;
}): Promise<{ bookmark: any | null; skippedSchema?: boolean; error?: string }> {
  const { userId, validQuestionId, tag, source, questionData, createdAt, existingNullTextMap } = params;
  const cleanTag = tag || "Standard";
  const cleanText = (questionData?.question_text || "").trim();

  if (!validQuestionId && !cleanText) {
    return { bookmark: null, skippedSchema: true };
  }

  // Deduplicate null-question_id items (PYQ / Daily) by trimmed question text
  if (!validQuestionId && cleanText) {
    let existing = existingNullTextMap?.get(cleanText);
    if (!existing) {
      try {
        const { data: rows } = await supabaseAdmin
          .from("bookmarks")
          .select("*")
          .eq("user_id", userId)
          .is("question_id", null);
        existing = (rows || []).find(
          (r: any) => String(r?.question_data?.question_text || "").trim() === cleanText
        );
      } catch {}
    }
    if (existing) {
      return { bookmark: existing };
    }
  }

  const fullPayload: Record<string, any> = {
    user_id: userId,
    tag: cleanTag,
    created_at: createdAt || new Date().toISOString(),
  };
  if (validQuestionId) fullPayload.question_id = validQuestionId;
  if (questionData) fullPayload.question_data = questionData;
  if (source) fullPayload.source = source;

  const firstRes = validQuestionId
    ? await supabaseAdmin
        .from("bookmarks")
        .upsert(fullPayload, { onConflict: "user_id,question_id" })
        .select("*")
        .maybeSingle()
    : await supabaseAdmin
        .from("bookmarks")
        .insert(fullPayload)
        .select("*")
        .maybeSingle();

  if (!firstRes.error) {
    return { bookmark: firstRes.data };
  }

  // Fallback when universal columns (question_data / source) have not been migrated yet:
  // only validQuestionId rows can be saved cleanly without ghost rows.
  if (isMissingColumnOrSchemaErr(firstRes.error)) {
    if (!validQuestionId) {
      return { bookmark: null, skippedSchema: true };
    }
    const minimalRes = await supabaseAdmin
      .from("bookmarks")
      .upsert(
        {
          user_id: userId,
          question_id: validQuestionId,
          tag: cleanTag,
          created_at: createdAt || new Date().toISOString(),
        },
        { onConflict: "user_id,question_id" }
      )
      .select("*")
      .maybeSingle();

    if (minimalRes.error) {
      return { bookmark: null, error: minimalRes.error.message };
    }
    return { bookmark: minimalRes.data };
  }

  return { bookmark: null, error: firstRes.error.message };
}

/**
 * Hydrate Question Bank fields onto cloud bookmark rows so both web and mobile sync callers
 * immediately have complete bilingual text, options, images, and topic/subject names.
 */
export async function hydrateCloudBookmarks(bookmarks: any[]): Promise<any[]> {
  if (!Array.isArray(bookmarks) || bookmarks.length === 0) return [];

  const questionIds = Array.from(
    new Set(
      bookmarks
        .map((b) => b.question_id)
        .filter((id): id is number => typeof id === "number" && id > 0)
    )
  );

  if (questionIds.length === 0) return bookmarks;

  const { data: questions } = await supabaseAdmin
    .from("questions")
    .select(
      "id, topic_id, question_text, question_text_hi, option_a, option_b, option_c, option_d, option_a_hi, option_b_hi, option_c_hi, option_d_hi, correct_answer, explanation, explanation_hi, image_url, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, exam_tag, tier_level, topics(id, title, subject_id, subjects(id, title))"
    )
    .in("id", questionIds);

  const qById = new Map<number, any>();
  (questions || []).forEach((q: any) => qById.set(q.id, q));

  return bookmarks.map((bm) => {
    const q = bm.question_id ? qById.get(bm.question_id) : null;
    if (!q) return bm;

    const topicObj = Array.isArray(q.topics) ? q.topics[0] : q.topics;
    const subjectObj = topicObj
      ? Array.isArray(topicObj.subjects)
        ? topicObj.subjects[0]
        : topicObj.subjects
      : null;

    const fallbackQuestionData: BookmarkQuestionPayload = {
      question_text: q.question_text,
      question_text_hi: q.question_text_hi || null,
      option_a: q.option_a || "",
      option_b: q.option_b || "",
      option_c: q.option_c || "",
      option_d: q.option_d || "",
      option_a_hi: q.option_a_hi || null,
      option_b_hi: q.option_b_hi || null,
      option_c_hi: q.option_c_hi || null,
      option_d_hi: q.option_d_hi || null,
      correct_answer: q.correct_answer || "A",
      explanation: q.explanation || null,
      explanation_hi: q.explanation_hi || null,
      image_url: q.image_url || null,
      option_a_image_url: q.option_a_image_url || null,
      option_b_image_url: q.option_b_image_url || null,
      option_c_image_url: q.option_c_image_url || null,
      option_d_image_url: q.option_d_image_url || null,
      subject: subjectObj?.title?.trim() || "General",
      topic: topicObj?.title?.trim() || "Question Bank",
      source: bm.source || "bank",
      sourceTitle: topicObj?.title?.trim() || "Question Bank",
    };

    return {
      ...bm,
      question_data: bm.question_data?.question_text ? bm.question_data : fallbackQuestionData,
    };
  });
}
