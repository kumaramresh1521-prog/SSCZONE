import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const MAX_DAYS_RETAINED = 30;
const MAX_HASH_DAYS = 7;
const MAX_HASHES_PER_DAY = 2000;

function getIstDateKey(date = new Date()): string {
  // Use IST (UTC+5:30) day boundaries so Indian student traffic aligns with calendar days.
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function buildDailyDeviceHash(req: NextRequest, dayKey: string, version: string): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0]?.trim() || req.headers.get("cf-connecting-ip") || "unknown";
  const ua = req.headers.get("user-agent") || "unknown";
  const salt = process.env.ADMIN_SECRET_KEY || "ssczone-anon-ping";
  return crypto
    .createHash("sha256")
    .update(`${dayKey}|${ip}|${ua}|${version}|${salt}`)
    .digest("hex")
    .slice(0, 16);
}

async function forwardToGa4MeasurementProtocol(params: {
  clientId: string;
  version: string;
  examSlug: string;
  platform: string;
}) {
  const measurementId = (
    process.env.GA_MEASUREMENT_ID ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    ""
  ).trim();
  const apiSecret = (process.env.GA_API_SECRET || "").trim();
  if (!measurementId || !apiSecret) return;

  try {
    await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
        measurementId
      )}&api_secret=${encodeURIComponent(apiSecret)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: params.clientId,
          events: [
            {
              name: "mobile_app_launch",
              params: {
                app_version: params.version,
                exam_slug: params.examSlug,
                app_platform: params.platform,
                engagement_time_msec: 100,
              },
            },
          ],
        }),
      }
    );
  } catch {
    // Best-effort GA4 forwarding; never fail mobile ping
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const version = String(body?.version || "1.1.0").slice(0, 24);
    const examSlug = String(body?.examSlug || "ssc-cgl").slice(0, 32);
    const platform = String(body?.platform || "android").slice(0, 20);

    const { data: cfgRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "mobile_app_config")
      .maybeSingle();

    if (!cfgRow?.value?.telemetry?.enabled) {
      return NextResponse.json(
        { recorded: false, reason: "telemetry_disabled" },
        { headers: CORS_HEADERS }
      );
    }

    const { data: existing } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "mobile_app_telemetry")
      .maybeSingle();

    const prev = (
      existing?.value && typeof existing.value === "object" ? existing.value : {}
    ) as any;

    const todayKey = getIstDateKey();
    const dailyHash = buildDailyDeviceHash(req, todayKey, version);

    const byVersion = { ...(prev.byVersion || {}) };
    const byExam = { ...(prev.byExam || {}) };
    byVersion[version] = Number(byVersion[version] || 0) + 1;
    byExam[examSlug] = Number(byExam[examSlug] || 0) + 1;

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
    const isNewDeviceToday = !todayHashes.includes(dailyHash);
    if (isNewDeviceToday && todayHashes.length < MAX_HASHES_PER_DAY) {
      todayHashes.push(dailyHash);
    }
    seenHashesByDate[todayKey] = todayHashes;

    const prevDay = byDate[todayKey] || { pings: 0, approxUnique: 0 };
    byDate[todayKey] = {
      pings: Number(prevDay.pings || 0) + 1,
      approxUnique: Math.max(Number(prevDay.approxUnique || 0), todayHashes.length),
    };

    // Prune older date buckets & daily hashes
    const sortedDates = Object.keys(byDate).sort();
    for (const dk of sortedDates.slice(0, Math.max(0, sortedDates.length - MAX_DAYS_RETAINED))) {
      delete byDate[dk];
    }
    const sortedHashDates = Object.keys(seenHashesByDate).sort();
    for (const dk of sortedHashDates.slice(0, Math.max(0, sortedHashDates.length - MAX_HASH_DAYS))) {
      delete seenHashesByDate[dk];
    }

    const nowIso = new Date().toISOString();
    const nextSummary = {
      totalPings: Number(prev.totalPings || 0) + 1,
      byVersion,
      byExam,
      byDate,
      seenHashesByDate,
      lastPingAt: nowIso,
    };

    await supabaseAdmin.from("site_settings").upsert(
      {
        key: "mobile_app_telemetry",
        value: nextSummary,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );

    void forwardToGa4MeasurementProtocol({
      clientId: `${dailyHash}.1`,
      version,
      examSlug,
      platform,
    });

    return NextResponse.json({ recorded: true }, { headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500, headers: CORS_HEADERS });
  }
}
