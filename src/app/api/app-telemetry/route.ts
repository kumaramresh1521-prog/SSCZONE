import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getAdsConfigAsync } from "@/lib/ads-store";
import { getWebPushStats } from "@/lib/web-push-server";
import { requireAdmin } from "@/lib/api-auth";
import {
  WEB_LIVE_TELEMETRY_KEY,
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

function getIstDateKey(offsetDays = 0): string {
  const istMs = Date.now() + 5.5 * 60 * 60 * 1000 + offsetDays * 86400 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export async function GET() {
  try {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const [
      usersRes,
      examsRes,
      papersRes,
      questionsRes,
      bookmarksRes,
      syllabusRes,
      attemptsRes,
      reportsCountRes,
      recentReportsRes,
      packagesRes,
      activeSubsRes,
      adsRes,
      pingRes,
      pushDevicesRes,
      cleanupStatsRes,
      webPushStatsRes,
      webLiveRes,
      liveAlertsStateRes,
    ] = await Promise.allSettled([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("exams")
        .select("id, title, slug, is_active, papers_count")
        .order("id", { ascending: true }),
      supabaseAdmin.from("previous_papers").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("questions").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("bookmarks").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("user_syllabus_progress").select("chapter_id", { count: "exact", head: true }),
      supabaseAdmin.from("test_attempts").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("question_reports").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("question_reports")
        .select("id, question_id, reason, status, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("packages")
        .select("id, title, exam_id, price, duration_days, features")
        .order("price"),
      supabaseAdmin
        .from("subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .gte("expires_at", nowIso),
      getAdsConfigAsync(),
      supabaseAdmin
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", "mobile_app_telemetry")
        .maybeSingle(),
      supabaseAdmin
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", "mobile_push_devices")
        .maybeSingle(),
      supabaseAdmin
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", "mobile_push_cleanup_stats")
        .maybeSingle(),
      getWebPushStats(),
      supabaseAdmin
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", WEB_LIVE_TELEMETRY_KEY)
        .maybeSingle(),
      getAdminLiveAlertsState(),
    ]);

    const getCount = (res: PromiseSettledResult<any>) =>
      res.status === "fulfilled" && !res.value?.error ? Number(res.value?.count || 0) : 0;

    const exams =
      examsRes.status === "fulfilled" && Array.isArray(examsRes.value?.data)
        ? examsRes.value.data
        : [];

    const recentReports =
      recentReportsRes.status === "fulfilled" && Array.isArray(recentReportsRes.value?.data)
        ? recentReportsRes.value.data
        : [];

    const packages =
      packagesRes.status === "fulfilled" && Array.isArray(packagesRes.value?.data)
        ? packagesRes.value.data
        : [];

    const adsConfig = adsRes.status === "fulfilled" ? adsRes.value : null;
    const adSlots = adsConfig
      ? Object.values(adsConfig.slots || {}).map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category || "custom",
          type: s.type,
          enabled: Boolean(s.enabled),
          title: s.promoCard?.title || s.affiliateBanner?.title || s.name,
        }))
      : [];

    const rawPing =
      pingRes.status === "fulfilled" && pingRes.value?.data?.value
        ? pingRes.value.data.value
        : {};
    const byDate: Record<string, { pings: number; approxUnique: number }> =
      rawPing?.byDate && typeof rawPing.byDate === "object" ? rawPing.byDate : {};

    const todayKey = getIstDateKey(0);
    let last7dPings = 0;
    let last7dApproxDevices = 0;
    let last30dPings = 0;
    const dailyTrend: Array<{ date: string; pings: number; approxUnique: number }> = [];
    for (let i = -6; i <= 0; i++) {
      const dk = getIstDateKey(i);
      const entry = byDate[dk] || { pings: 0, approxUnique: 0 };
      const pings = Number(entry.pings || 0);
      const uniq = Number(entry.approxUnique || 0);
      last7dPings += pings;
      last7dApproxDevices += uniq;
      dailyTrend.push({ date: dk, pings, approxUnique: uniq });
    }
    for (let i = -29; i <= 0; i++) {
      const dk = getIstDateKey(i);
      last30dPings += Number(byDate[dk]?.pings || 0);
    }

    const activeNowHashes: Record<string, number> =
      rawPing?.activeNowHashes && typeof rawPing.activeNowHashes === "object"
        ? rawPing.activeNowHashes
        : {};
    let onlineNow15m = 0;
    let onlineNow60m = 0;
    for (const ts of Object.values(activeNowHashes)) {
      if (typeof ts !== "number") continue;
      const age = nowMs - ts;
      if (age <= 60 * 60 * 1000) onlineNow60m += 1;
      if (age <= 15 * 60 * 1000) onlineNow15m += 1;
    }

    const pingSummary = {
      totalPings: Number(rawPing?.totalPings || 0),
      byVersion: rawPing?.byVersion || {},
      byExam: rawPing?.byExam || {},
      lastPingAt: rawPing?.lastPingAt || null,
      todayPings: Number(byDate[todayKey]?.pings || 0),
      todayApproxDevices: Number(byDate[todayKey]?.approxUnique || 0),
      last7dPings,
      last7dApproxDevices,
      last30dPings,
      onlineNow15m,
      onlineNow60m,
      dailyTrend,
    };

    // Registered App Push Devices Breakdown
    const rawDevMap =
      pushDevicesRes.status === "fulfilled" &&
      pushDevicesRes.value?.data?.value &&
      typeof pushDevicesRes.value.data.value === "object"
        ? (pushDevicesRes.value.data.value as Record<string, any>)
        : {};
    const devList = Object.values(rawDevMap);
    let playCount = 0;
    let websiteCount = 0;
    let permGranted = 0;
    let last24h = 0;
    let last7d = 0;
    let last30d = 0;
    let newToday = 0;
    let newLast7d = 0;
    let trackedFirstSeenCount = 0;
    let latestAt: string | null = null;
    const devByVersion: Record<string, number> = {};
    const devByExam: Record<string, number> = {};

    for (const d of devList) {
      if (d?.flavor === "play") playCount += 1;
      else websiteCount += 1;
      if (d?.permissionGranted !== false) permGranted += 1;
      const v = String(d?.appVersion || "unknown");
      const ex = String(d?.examSlug || "ssc-cgl");
      devByVersion[v] = (devByVersion[v] || 0) + 1;
      devByExam[ex] = (devByExam[ex] || 0) + 1;
      const ts = new Date(d?.updatedAt || 0).getTime();
      if (ts && nowMs - ts <= 24 * 3600 * 1000) last24h += 1;
      if (ts && nowMs - ts <= 7 * 24 * 3600 * 1000) last7d += 1;
      if (ts && nowMs - ts <= 30 * 24 * 3600 * 1000) last30d += 1;
      if (d?.firstSeenAt) {
        trackedFirstSeenCount += 1;
        const fts = new Date(d.firstSeenAt).getTime();
        if (fts && nowMs - fts <= 24 * 3600 * 1000) newToday += 1;
        if (fts && nowMs - fts <= 7 * 24 * 3600 * 1000) newLast7d += 1;
      }
      if (d?.updatedAt && (!latestAt || d.updatedAt > latestAt)) {
        latestAt = d.updatedAt;
      }
    }

    const rawCleanup =
      cleanupStatsRes.status === "fulfilled" &&
      cleanupStatsRes.value?.data?.value &&
      typeof cleanupStatsRes.value.data.value === "object"
        ? (cleanupStatsRes.value.data.value as Record<string, any>)
        : null;
    const cleanupStats = rawCleanup
      ? {
          lastCheckedAt: rawCleanup.lastCheckedAt || null,
          checkedTotal: Number(rawCleanup.checkedTotal || 0),
          activeInstalled: Number(rawCleanup.activeInstalled || 0),
          uninstalledRemoved: Number(rawCleanup.uninstalledRemoved || 0),
          cumulativeUninstalled: Number(rawCleanup.cumulativeUninstalled || 0),
          unknownSkipped: Number(rawCleanup.unknownSkipped || 0),
        }
      : {
          lastCheckedAt: null,
          checkedTotal: 0,
          activeInstalled: 0,
          uninstalledRemoved: 0,
          cumulativeUninstalled: 0,
          unknownSkipped: 0,
        };

    const webPush =
      webPushStatsRes.status === "fulfilled" && webPushStatsRes.value
        ? {
            configured: webPushStatsRes.value.configured,
            totalSubscribers: webPushStatsRes.value.totalSubscribers,
            mobileCount: webPushStatsRes.value.mobileCount,
            desktopCount: webPushStatsRes.value.desktopCount,
            last24h: webPushStatsRes.value.last24h,
          }
        : {
            configured: false,
            totalSubscribers: 0,
            mobileCount: 0,
            desktopCount: 0,
            last24h: 0,
          };

    // Website Live Presence Telemetry
    const rawWeb =
      webLiveRes.status === "fulfilled" && webLiveRes.value?.data?.value
        ? webLiveRes.value.data.value
        : {};
    const webByDate: Record<string, { pings: number; approxUnique: number }> =
      rawWeb?.byDate && typeof rawWeb.byDate === "object" ? rawWeb.byDate : {};
    const webSessions: Record<string, any> =
      rawWeb?.activeNowSessions && typeof rawWeb.activeNowSessions === "object"
        ? rawWeb.activeNowSessions
        : {};
    let webOnline15m = 0;
    let webOnline60m = 0;
    let webLoggedIn15m = 0;
    for (const s of Object.values(webSessions)) {
      const ts = typeof s === "number" ? s : Number(s?.ts || 0);
      if (!ts) continue;
      const age = nowMs - ts;
      if (age <= 60 * 60 * 1000) webOnline60m += 1;
      if (age <= 15 * 60 * 1000) {
        webOnline15m += 1;
        if (s && typeof s === "object" && s.userId) webLoggedIn15m += 1;
      }
    }
    const rawTopPaths =
      rawWeb?.topPathsByDate?.[todayKey] && typeof rawWeb.topPathsByDate[todayKey] === "object"
        ? (rawWeb.topPathsByDate[todayKey] as Record<string, number>)
        : {};
    const topPages = Object.entries(rawTopPaths)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, 5)
      .map(([path, hits]) => ({ path, hits: Number(hits || 0) }));

    const webLive = {
      onlineNow15m: webOnline15m,
      onlineNow60m: webOnline60m,
      loggedInNow15m: webLoggedIn15m,
      todayPings: Number(webByDate[todayKey]?.pings || 0),
      todayApproxVisitors: Number(webByDate[todayKey]?.approxUnique || 0),
      totalPings: Number(rawWeb?.totalPings || 0),
      lastPingAt: rawWeb?.lastPingAt || null,
      topPages,
    };

    const liveAlertsState =
      liveAlertsStateRes.status === "fulfilled" && liveAlertsStateRes.value
        ? liveAlertsStateRes.value
        : { threshold: 5, cooldownMinutes: 30, lastAlertAt: null, alerts: [] };

    return NextResponse.json(
      {
        checkedAt: nowIso,
        counts: {
          users: getCount(usersRes),
          exams: exams.filter((e: any) => e.is_active !== false).length,
          totalExams: exams.length,
          papers: getCount(papersRes),
          questions: getCount(questionsRes),
          bookmarks: getCount(bookmarksRes),
          syllabusRows: getCount(syllabusRes),
          testAttempts: getCount(attemptsRes),
          reports: getCount(reportsCountRes),
          activeSubscriptions: getCount(activeSubsRes),
          packages: packages.length,
        },
        exams,
        recentReports,
        packages,
        adsSummary: {
          enabledGlobally: Boolean(adsConfig?.enabledGlobally),
          inlineInterval: adsConfig?.inlineInterval || 5,
          slots: adSlots,
        },
        pingSummary,
        webLive,
        combinedLive15m: onlineNow15m + webOnline15m,
        liveAlerts: {
          threshold: liveAlertsState.threshold,
          lastAlertAt: liveAlertsState.lastAlertAt,
          unreadCount: liveAlertsState.alerts.filter((a) => !a.read).length,
          recent: liveAlertsState.alerts.slice(0, 10),
        },
        registeredDevices: {
          total: devList.length,
          playCount,
          websiteCount,
          permGranted,
          last24h,
          last7d,
          last30d,
          newToday,
          newLast7d,
          trackedFirstSeenCount,
          latestAt,
          byVersion: devByVersion,
          byExam: devByExam,
          cleanupStats,
        },
        webPush,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to load mobile telemetry" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const nowIso = new Date().toISOString();
    const emptyTelemetry = {
      totalPings: 0,
      byVersion: {},
      byExam: {},
      byDate: {},
      seenHashesByDate: {},
      activeNowHashes: {},
      lastPingAt: null,
    };
    const { error } = await supabaseAdmin.from("site_settings").upsert(
      {
        key: "mobile_app_telemetry",
        value: emptyTelemetry,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, clearedAt: nowIso });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to clear telemetry pings" },
      { status: 500 }
    );
  }
}
