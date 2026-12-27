import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/api-auth";
import type { RegisteredPushDevice } from "../register/route";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEVICES_SETTINGS_KEY = "mobile_push_devices";
const CLEANUP_STATS_KEY = "mobile_push_cleanup_stats";

/**
 * Admin-only breakdown of currently installed mobile devices (never returns raw FCM tokens!).
 * Separates Logged-in App Users vs Guest App Users vs Website/Total Signed-up Accounts
 * so `/app-admin` shows clear, non-overlapping counts.
 */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const [devRes, statsRes, profilesRes] = await Promise.all([
      supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", DEVICES_SETTINGS_KEY)
        .maybeSingle(),
      supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", CLEANUP_STATS_KEY)
        .maybeSingle(),
      supabaseAdmin
        .from("profiles")
        .select("id, email, full_name, created_at"),
    ]);

    const devicesMap: Record<string, RegisteredPushDevice> =
      devRes.data?.value && typeof devRes.data.value === "object" && !Array.isArray(devRes.data.value)
        ? (devRes.data.value as Record<string, RegisteredPushDevice>)
        : {};

    const cleanupStats =
      statsRes.data?.value && typeof statsRes.data.value === "object"
        ? (statsRes.data.value as Record<string, any>)
        : {};

    const profiles = Array.isArray(profilesRes.data) ? profilesRes.data : [];
    const profilesById = new Map<string, { id: string; email?: string; full_name?: string }>();
    for (const p of profiles) {
      if (p?.id) profilesById.set(String(p.id), p);
    }

    const devices = Object.entries(devicesMap)
      .map(([id, d]) => {
        const uid = typeof d?.userId === "string" && d.userId ? d.userId : null;
        const prof = uid ? profilesById.get(uid) : null;
        const isGuest = !uid;
        return {
          id: id.slice(0, 8),
          isGuest,
          userLabel: prof
            ? String(prof.full_name || "").trim() || String(prof.email || "User")
            : uid
            ? `User (${uid.slice(0, 8)})`
            : "Guest",
          email: prof?.email ? String(prof.email) : null,
          appVersion: String(d?.appVersion || "unknown"),
          flavor: String(d?.flavor || "play"),
          examSlug: String(d?.examSlug || "ssc-cgl"),
          permissionGranted: d?.permissionGranted !== false,
          firstSeenAt: d?.firstSeenAt || null,
          updatedAt: d?.updatedAt || null,
        };
      })
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));

    const loggedInUserIds = new Set<string>();
    let loggedInDevices = 0;
    let guestDevices = 0;
    let playCount = 0;
    let websiteCount = 0;
    let notifOnCount = 0;

    for (const [_, d] of Object.entries(devicesMap)) {
      const uid = typeof d?.userId === "string" && d.userId ? d.userId : null;
      if (uid) {
        loggedInDevices += 1;
        loggedInUserIds.add(uid);
      } else {
        guestDevices += 1;
      }
      if (String(d?.flavor || "play").toLowerCase() === "play") playCount += 1;
      else websiteCount += 1;
      if (d?.permissionGranted !== false) notifOnCount += 1;
    }

    const totalSignedUpAccounts = profiles.length;
    const webOrInactiveAccounts = Math.max(0, totalSignedUpAccounts - loggedInUserIds.size);
    const approxCombinedUsers = totalSignedUpAccounts + guestDevices;

    return NextResponse.json(
      {
        checkedAt: new Date().toISOString(),
        summary: {
          totalInstalled: devices.length,
          loggedInDevices,
          uniqueLoggedInUsers: loggedInUserIds.size,
          guestDevices,
          playCount,
          websiteCount,
          notifOnCount,
          totalSignedUpAccounts,
          webOrInactiveAccounts,
          approxCombinedUsers,
          uninstalledRemoved: Number(cleanupStats.cumulativeUninstalled || 0),
          lastCleanupAt: cleanupStats.lastCheckedAt || null,
        },
        devices,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load installed device breakdown" },
      { status: 500 }
    );
  }
}
