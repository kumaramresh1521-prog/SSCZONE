import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  REPORT_RESOLUTIONS_KEY,
  type ReportResolutionMeta,
} from "@/lib/push-notify-helpers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.id) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const [qrRes, metaRes] = await Promise.all([
      supabaseAdmin
        .from("question_reports")
        .select("id, question_id, raw_question_id, reason, description, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", REPORT_RESOLUTIONS_KEY)
        .maybeSingle(),
    ]);

    const resMap: Record<string, ReportResolutionMeta> =
      metaRes.data?.value && typeof metaRes.data.value === "object"
        ? (metaRes.data.value as Record<string, ReportResolutionMeta>)
        : {};

    const reports = (qrRes.data || []).map((r: any) => {
      const meta = resMap[String(r.id)];
      return {
        id: r.id,
        question_id: r.question_id,
        raw_question_id: r.raw_question_id || null,
        reason: r.reason || "Issue reported",
        description: r.description || "",
        status: r.status || "pending",
        created_at: r.created_at,
        admin_note: meta?.adminNote || "",
        resolved_at: meta?.resolvedAt || null,
      };
    });

    return NextResponse.json(
      { reports },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load your reports" },
      { status: 500 }
    );
  }
}
