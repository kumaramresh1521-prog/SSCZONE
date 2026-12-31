import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";
import {
  WEB_LIVE_TELEMETRY_KEY,
  recordAndCheckLiveUsersAlert,
} from "@/lib/push-notify-helpers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MAX_DAYS_RETAINED = 30;
const MAX_HASH_DAYS = 7;
const MAX_SESSIONS = 2000;
const MAX_PATHS = 20;

function getIstDateKey(date = new Date()): string {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function sanitizePath(raw: unknown): string {
  const s = typeof raw === "string" ? raw.trim() : "/";
  if (!s.startsWith("/")) return "/";
  return s.split("?")[0].slice(0, 80) || "/";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const pagePath = sanitizePath(body?.pagePath);

    // Do not inflate student traffic counts from admin panel activity
    if (pagePath.startsWith("/admin")) {
      return NextResponse.json({ recorded: false, reason: "admin_route" });
    }

    const rawSessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
    const fwd = req.headers.get("x-forwarded-for") || "";
    const ip = fwd.split(",")[0]?.trim() || req.headers.get("cf-connecting-ip") || "unknown";
    const ua = req.headers.get("user-agent") || "unknown";
    const salt = process.env.ADMIN_SECRET_KEY || "ssczone-web-presence";
    const sessionHash = crypto
      .createHash("sha256")
      .update(`${rawSessionId || ip + "|" + ua}|${salt}`)
      .digest("hex")
      .slice(0, 16);

    // Optional server-verified userId (best-effort)
    let userId: string | null = null;
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.id) userId = user.id;
    } catch {}

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const todayKey = getIstDateKey(new Date(nowMs));

    const { data: existing } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", WEB_LIVE_TELEMETRY_KEY)
      .maybeSingle();

    const prev =
      existing?.value && typeof existing.value === "object" ? (existing.value as any) : {};

    const byDate: Record<string, { pings: number; approxUnique: number }> = {
      ...(prev.byDate && typeof prev.byDate === "object" ? prev.byDate : {}),
    };
    const seenHashesByDate: Record<string, string[]> = {
      ...(prev.seenHashesByDate && typeof prev.seenHashesByDate === "object"
        ? prev.seenHashesByDate
        : {}),
    };

    const todayHashes = Array.isArray(seenHashesByDate[todayKey])
      ? [...seenHashesByDate[todayKey]]
      : [];
    if (!todayHashes.includes(sessionHash) && todayHashes.length < MAX_SESSIONS) {
      todayHashes.push(sessionHash);
    }
    seenHashesByDate[todayKey] = todayHashes;

    const prevDay = byDate[todayKey] || { pings: 0, approxUnique: 0 };
    byDate[todayKey] = {
      pings: Number(prevDay.pings || 0) + 1,
      approxUnique: Math.max(Number(prevDay.approxUnique || 0), todayHashes.length),
    };

    const sortedDates = Object.keys(byDate).sort();
    for (const dk of sortedDates.slice(0, Math.max(0, sortedDates.length - MAX_DAYS_RETAINED))) {
      delete byDate[dk];
    }
    const sortedHashDates = Object.keys(seenHashesByDate).sort();
    for (const dk of sortedHashDates.slice(0, Math.max(0, sortedHashDates.length - MAX_HASH_DAYS))) {
      delete seenHashesByDate[dk];
    }

    const prevSessions: Record<string, any> =
      prev.activeNowSessions && typeof prev.activeNowSessions === "object"
        ? prev.activeNowSessions
        : {};
    const freshEntries = Object.entries(prevSessions).filter(([, v]) => {
      const ts = typeof v === "number" ? v : Number(v?.ts || 0);
      return ts && nowMs - ts <= 60 * 60 * 1000;
    });
    const sessionMap: Record<string, { ts: number; path: string; userId: string | null }> = {};
    for (const [k, v] of freshEntries) {
      sessionMap[k] =
        typeof v === "number"
          ? { ts: v, path: "/", userId: null }
          : {
              ts: Number(v.ts || 0),
              path: sanitizePath(v.path),
              userId: typeof v.userId === "string" && v.userId ? v.userId : null,
            };
    }

    sessionMap[sessionHash] = {
      ts: nowMs,
      path: pagePath,
      userId: userId || sessionMap[sessionHash]?.userId || null,
    };

    const activeNowSessions = Object.fromEntries(
      Object.entries(sessionMap)
        .sort((a, b) => b[1].ts - a[1].ts)
        .slice(0, MAX_SESSIONS)
    );

    // Lightweight daily page counter
    const topPathsToday: Record<string, number> = {
      ...(prev.topPathsByDate?.[todayKey] && typeof prev.topPathsByDate[todayKey] === "object"
        ? prev.topPathsByDate[todayKey]
        : {}),
    };
    topPathsToday[pagePath] = Number(topPathsToday[pagePath] || 0) + 1;
    const trimmedPaths = Object.fromEntries(
      Object.entries(topPathsToday)
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_PATHS)
    );
    const topPathsByDate: Record<string, Record<string, number>> = {
      [todayKey]: trimmedPaths,
    };

    await supabaseAdmin.from("site_settings").upsert(
      {
        key: WEB_LIVE_TELEMETRY_KEY,
        value: {
          totalPings: Number(prev.totalPings || 0) + 1,
          byDate,
          seenHashesByDate,
          activeNowSessions,
          topPathsByDate,
          lastPingAt: nowIso,
        },
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );

    // Fire 5+ combined live user alert (non-blocking)
    let alertResult = null;
    try {
      alertResult = await recordAndCheckLiveUsersAlert();
    } catch {}

    return NextResponse.json({ recorded: true, alert: alertResult });
  } catch (err: any) {
    return NextResponse.json({ recorded: false, error: err?.message }, { status: 500 });
  }
}
