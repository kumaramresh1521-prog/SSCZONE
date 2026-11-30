import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    let body: { confirmation?: string } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    if (String(body?.confirmation || "").trim().toUpperCase() !== "DELETE") {
      return NextResponse.json(
        { error: 'Confirmation text "DELETE" is required to delete your account.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    let userId: string | null = null;
    let userEmail: string | null = null;

    // 1. Mobile / API clients send Authorization: Bearer <access_token>
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const { data, error } = await supabaseAdmin.auth.getUser(token);
        if (!error && data?.user) {
          userId = data.user.id;
          userEmail = data.user.email || null;
        }
      }
    }

    // 2. Website users can also authenticate via SSR cookies
    if (!userId) {
      try {
        const serverSupabase = await createServerClient();
        const {
          data: { user },
        } = await serverSupabase.auth.getUser();
        if (user) {
          userId = user.id;
          userEmail = user.email || null;
        }
      } catch {
        // Ignore cookie errors when bearer failed
      }
    }

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in again to delete your account." },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    // Safety guard so admin accounts cannot be self-deleted accidentally from consumer UI
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();

    if (profile?.is_admin) {
      return NextResponse.json(
        {
          error:
            "Administrator accounts cannot be self-deleted here. Please use the admin console or contact support@ssczone.com.",
        },
        { status: 403, headers: CORS_HEADERS }
      );
    }

    // Clean up child answers linked to user's test_attempts first (if FK exists)
    try {
      const { data: userAttempts } = await supabaseAdmin
        .from("test_attempts")
        .select("id")
        .eq("user_id", userId);

      const attemptIds = (userAttempts || []).map((a: any) => a.id).filter(Boolean);
      if (attemptIds.length > 0) {
        await supabaseAdmin.from("user_answers").delete().in("attempt_id", attemptIds);
      }
    } catch {}

    // Best-effort cleanup across user-owned tables before auth.admin.deleteUser
    await Promise.allSettled([
      supabaseAdmin.from("user_answers").delete().eq("user_id", userId),
      supabaseAdmin.from("test_attempts").delete().eq("user_id", userId),
      supabaseAdmin.from("bookmarks").delete().eq("user_id", userId),
      supabaseAdmin.from("user_syllabus_progress").delete().eq("user_id", userId),
      supabaseAdmin.from("question_reports").delete().eq("user_id", userId),
      supabaseAdmin.from("subscriptions").delete().eq("user_id", userId),
      supabaseAdmin.from("profiles").delete().eq("id", userId),
    ]);

    const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteAuthError) {
      return NextResponse.json(
        { error: deleteAuthError.message || "Failed to delete authentication account." },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        deletedEmail: userEmail,
        message: "Your SSCZone account and associated cloud data have been permanently deleted.",
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to complete account deletion request." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
