import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getBookmarkRequestUser,
  resolveVerifiedBankQuestionId,
  saveBookmarkForUser,
} from "@/lib/bookmark-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getBookmarkRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { items } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: true, syncedCount: 0 });
    }

    // Fetch existing bookmarks for this user to avoid duplicates
    const { data: existingBookmarks } = await supabaseAdmin
      .from("bookmarks")
      .select("*")
      .eq("user_id", user.id);

    const existingQuestionIds = new Set<number>(
      (existingBookmarks || []).map((b: any) => b.question_id).filter(Boolean)
    );
    const existingNullTextMap = new Map<string, any>();
    (existingBookmarks || []).forEach((b: any) => {
      const t = String(b?.question_data?.question_text || "").trim();
      if (!b.question_id && t) {
        existingNullTextMap.set(t, b);
      }
    });

    let syncedCount = 0;

    for (const item of items) {
      const effectiveSource = item.source;
      const validQuestionId = await resolveVerifiedBankQuestionId(item.questionId, effectiveSource);
      if (validQuestionId && existingQuestionIds.has(validQuestionId)) continue;

      const questionData = item.question_text
        ? {
            question_text: item.question_text,
            question_text_hi: item.question_text_hi,
            option_a: item.option_a,
            option_b: item.option_b,
            option_c: item.option_c,
            option_d: item.option_d,
            option_a_hi: item.option_a_hi,
            option_b_hi: item.option_b_hi,
            option_c_hi: item.option_c_hi,
            option_d_hi: item.option_d_hi,
            correct_answer: item.correct_answer,
            explanation: item.explanation,
            explanation_hi: item.explanation_hi,
            image_url: item.image_url,
            option_a_image_url: item.option_a_image_url,
            option_b_image_url: item.option_b_image_url,
            option_c_image_url: item.option_c_image_url,
            option_d_image_url: item.option_d_image_url,
            subject: item.subject,
            topic: item.topic,
            source: effectiveSource,
            sourceTitle: item.sourceTitle,
          }
        : null;

      const cleanText = String(item.question_text || "").trim();
      if (!validQuestionId && cleanText && existingNullTextMap.has(cleanText)) continue;

      const { bookmark } = await saveBookmarkForUser({
        userId: user.id,
        validQuestionId,
        tag: item.tag || "Standard",
        source: effectiveSource,
        questionData,
        createdAt: item.collectedAt || item.savedAt || new Date().toISOString(),
        existingNullTextMap,
      });

      if (bookmark) {
        syncedCount++;
        if (validQuestionId) existingQuestionIds.add(validQuestionId);
        if (!validQuestionId && cleanText) existingNullTextMap.set(cleanText, bookmark);
      }
    }

    return NextResponse.json({ success: true, syncedCount });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to sync bookmarks" }, { status: 500 });
  }
}
