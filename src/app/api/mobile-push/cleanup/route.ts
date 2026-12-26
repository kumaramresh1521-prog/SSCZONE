import crypto from "crypto";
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

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function resolveFirebaseServiceAccount(): ServiceAccountCreds | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          projectId: String(
            parsed.project_id || process.env.FIREBASE_PROJECT_ID || "ssczone-app-push"
          ),
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch {}
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  const projectId = (process.env.FIREBASE_PROJECT_ID || "ssczone-app-push").trim();
  if (clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function fetchGoogleFcmAccessToken(creds: ServiceAccountCreds): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3500,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = base64Url(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });

  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(
      tokenJson?.error_description || tokenJson?.error || "OAuth token request failed"
    );
  }
  return String(tokenJson.access_token);
}

/**
 * Checks every stored FCM device token using `validate_only: true` (zero notifications sent!).
 * Removes only definitively dead/uninstalled tokens (UNREGISTERED, INVALID_ARGUMENT token error,
 * or SENDER_ID_MISMATCH) and persists cumulative uninstalled stats for `/app-admin`.
 */
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const creds = resolveFirebaseServiceAccount();
    if (!creds) {
      return NextResponse.json(
        {
          error:
            "Firebase service account not configured. Check FIREBASE_SERVICE_ACCOUNT_JSON on server.",
        },
        { status: 412 }
      );
    }

    const [devRes, statsRes] = await Promise.all([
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
    ]);

    const currentMap: Record<string, RegisteredPushDevice> =
      devRes.data?.value && typeof devRes.data.value === "object" && !Array.isArray(devRes.data.value)
        ? { ...(devRes.data.value as Record<string, RegisteredPushDevice>) }
        : {};

    const entries = Object.entries(currentMap);
    const accessToken = await fetchGoogleFcmAccessToken(creds);
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
      creds.projectId
    )}/messages:send`;

    let aliveCount = 0;
    let unknownCount = 0;
    const deadIds: string[] = [];

    const BATCH_SIZE = 15;
    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const batch = entries.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async ([tokenId, device]) => {
          const tok = String(device?.token || "").trim();
          if (!tok) {
            deadIds.push(tokenId);
            return;
          }

          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            let res: Response;
            try {
              res = await fetch(endpoint, {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  "Content-Type": "application/json",
                },
                signal: controller.signal,
                body: JSON.stringify({
                  validate_only: true,
                  message: {
                    token: tok,
                    data: { type: "health_check" },
                  },
                }),
              });
            } finally {
              clearTimeout(timer);
            }

            if (res.ok) {
              aliveCount += 1;
              return;
            }

            const errJson = await res.json().catch(() => ({}));
            const fcmErrCode = Array.isArray(errJson?.error?.details)
              ? String(errJson.error.details[0]?.errorCode || "")
              : "";
            const errMsg = String(errJson?.error?.message || "");

            const isDefinitivelyDead =
              res.status === 404 ||
              fcmErrCode === "UNREGISTERED" ||
              fcmErrCode === "SENDER_ID_MISMATCH" ||
              (res.status === 400 &&
                (fcmErrCode === "INVALID_ARGUMENT" ||
                  /registration token is not a valid/i.test(errMsg)));

            if (isDefinitivelyDead) {
              deadIds.push(tokenId);
            } else {
              // Keep device on transient/rate-limit errors so real users are never wrongly pruned
              unknownCount += 1;
            }
          } catch {
            unknownCount += 1;
          }
        })
      );
    }

    const nowIso = new Date().toISOString();
    for (const id of deadIds) {
      delete currentMap[id];
    }

    if (deadIds.length > 0) {
      await supabaseAdmin.from("site_settings").upsert(
        {
          key: DEVICES_SETTINGS_KEY,
          value: currentMap,
          updated_at: nowIso,
        },
        { onConflict: "key" }
      );
    }

    const prevStats =
      statsRes.data?.value && typeof statsRes.data.value === "object"
        ? (statsRes.data.value as Record<string, any>)
        : {};
    const prevCumulative = Number(prevStats.cumulativeUninstalled || 0);
    const nextStats = {
      lastCheckedAt: nowIso,
      checkedTotal: entries.length,
      activeInstalled: aliveCount,
      uninstalledRemoved: deadIds.length,
      cumulativeUninstalled: prevCumulative + deadIds.length,
      unknownSkipped: unknownCount,
    };

    await supabaseAdmin.from("site_settings").upsert(
      {
        key: CLEANUP_STATS_KEY,
        value: nextStats,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );

    const byVersion: Record<string, number> = {};
    Object.values(currentMap).forEach((d) => {
      const v = String(d?.appVersion || "unknown");
      byVersion[v] = (byVersion[v] || 0) + 1;
    });

    return NextResponse.json({
      success: true,
      ...nextStats,
      remainingDevices: Object.keys(currentMap).length,
      byVersion,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to verify active devices" },
      { status: 500 }
    );
  }
}
