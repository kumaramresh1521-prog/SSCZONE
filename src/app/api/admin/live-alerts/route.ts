import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/api-auth";
import {
  ADMIN_LIVE_ALERTS_KEY,
  computeCurrentLiveCounts,
  getAdminLiveAlertsState,
} from "@/lib/push-notify-helpers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const [counts, state] = await Promise.all([
      computeCurrentLiveCounts(),
      getAdminLiveAlertsState(),
    ]);

    const unreadCount = state.alerts.filter((a) => !a.read).length;
    return NextResponse.json(
      {
        ...counts,
        threshold: state.threshold,
        cooldownMinutes: state.cooldownMinutes,
        lastAlertAt: state.lastAlertAt,
        unreadCount,
        alerts: state.alerts.slice(0, 15),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load live alerts" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => ({}));
    const state = await getAdminLiveAlertsState();

    const nextThreshold =
      typeof body?.threshold === "number" && Number.isFinite(body.threshold)
        ? Math.min(1000, Math.max(1, Math.round(body.threshold)))
        : state.threshold;

    const nextAlerts = body?.markAllRead
      ? state.alerts.map((a) => ({ ...a, read: true }))
      : typeof body?.readId === "string"
      ? state.alerts.map((a) => (a.id === body.readId ? { ...a, read: true } : a))
      : state.alerts;

    const nextState = {
      ...state,
      threshold: nextThreshold,
      alerts: nextAlerts,
    };

    const nowIso = new Date().toISOString();
    await supabaseAdmin.from("site_settings").upsert(
      {
        key: ADMIN_LIVE_ALERTS_KEY,
        value: nextState,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );

    return NextResponse.json({
      success: true,
      threshold: nextState.threshold,
      unreadCount: nextState.alerts.filter((a) => !a.read).length,
      alerts: nextState.alerts.slice(0, 15),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update live alerts" },
      { status: 500 }
    );
  }
}
