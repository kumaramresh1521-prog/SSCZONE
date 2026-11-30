import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getBookmarkRequestUser,
  hydrateCloudBookmarks,
  resolveVerifiedBankQuestionId,
  saveBookmarkForUser,
} from "@/lib/bookmark-server";

export const dynamic = "force-dynamic";

// GET: Fetch all bookmarks for the authenticated user (hydrated with Question Bank details)
export async function GET(req: NextRequest) {
  try {
    const user = await getBookmarkRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: bookmarks, error } = await supabaseAdmin
      .from("bookmarks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const hydrated = await hydrateCloudBookmarks(bookmarks || []);
    return NextResponse.json({ success: true, bookmarks: hydrated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load bookmarks" }, { status: 500 });
  }
}

// POST: Save or sync a bookmark
export async function POST(req: NextRequest) {
  try {
    const user = await getBookmarkRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { questionId, tag, questionData, source } = body;

    const effectiveSource = source || questionData?.source;
    const validQuestionId = await resolveVerifiedBankQuestionId(questionId, effectiveSource);

    const { bookmark, skippedSchema, error } = await saveBookmarkForUser({
      userId: user.id,
      validQuestionId,
      tag: tag || "Standard",
      source: effectiveSource,
      questionData,
    });

    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      bookmark,
      skippedSchema: Boolean(skippedSchema),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to save bookmark" }, { status: 500 });
  }
}

// DELETE: Remove a bookmark
export async function DELETE(req: NextRequest) {
  try {
    const user = await getBookmarkRequestUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const questionId = searchParams.get("questionId");
    const questionText = searchParams.get("questionText")?.trim();

    let query = supabaseAdmin.from("bookmarks").delete().eq("user_id", user.id);

    if (id) {
      query = query.eq("id", id);
    } else if (questionId) {
      query = query.eq("question_id", questionId);
    } else if (questionText) {
      const { data: nullRows } = await supabaseAdmin
        .from("bookmarks")
        .select("id, question_data")
        .eq("user_id", user.id)
        .is("question_id", null);

      const matchIds = (nullRows || [])
        .filter((r: any) => String(r?.question_data?.question_text || "").trim() === questionText)
        .map((r: any) => r.id);

      if (matchIds.length === 0) {
        return NextResponse.json({ success: true });
      }
      query = query.in("id", matchIds);
    } else {
      return NextResponse.json({ error: "Missing bookmark id or questionId" }, { status: 400 });
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete bookmark" }, { status: 500 });
  }
}
