import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/api-auth";
import { mergeMobileAppConfig } from "@/lib/mobile-app-config";
import type { RegisteredPushDevice } from "../register/route";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEVICES_SETTINGS_KEY = "mobile_push_devices";
const HISTORY_SETTINGS_KEY = "mobile_push_history";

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
          projectId: String(parsed.project_id || process.env.FIREBASE_PROJECT_ID || "ssczone-app-push"),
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
    throw new Error(tokenJson?.error_description || tokenJson?.error || "OAuth token request failed");
  }
  return String(tokenJson.access_token);
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const creds = resolveFirebaseServiceAccount();
    const [devRes, histRes] = await Promise.all([
      supabaseAdmin.from("site_settings").select("value").eq("key", DEVICES_SETTINGS_KEY).maybeSingle(),
      supabaseAdmin.from("site_settings").select("value").eq("key", HISTORY_SETTINGS_KEY).maybeSingle(),
    ]);

    const devicesObj: Record<string, RegisteredPushDevice> =
      devRes.data?.value && typeof devRes.data.value === "object" ? devRes.data.value : {};
    const devices = Object.values(devicesObj);
    const byExam: Record<string, number> = {};
    const byFlavor: Record<string, number> = {};

    devices.forEach((d) => {
      const ex = d.examSlug || "ssc-cgl";
      const fl = d.flavor || "website";
      byExam[ex] = (byExam[ex] || 0) + 1;
      byFlavor[fl] = (byFlavor[fl] || 0) + 1;
    });

    const history = Array.isArray(histRes.data?.value) ? histRes.data.value : [];

    return NextResponse.json({
      configured: Boolean(creds),
      projectId: creds?.projectId || "ssczone-app-push",
      registeredDevicesCount: devices.length,
      byExam,
      byFlavor,
      history,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load push status" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => null);
    const title = String(body?.title || "").trim();
    const message = String(body?.body || "").trim();
    const topic = String(body?.topic || "all_users").trim();
    const targetToken = String(body?.targetToken || "").trim();
    const actionType = String(body?.actionType || "notifications").trim();
    const actionTarget = String(body?.actionTarget || "").trim();
    const alsoAddToFeed = Boolean(body?.alsoAddToFeed);

    if (!title || !message) {
      return NextResponse.json({ error: "Title and message are required" }, { status: 400 });
    }

    const creds = resolveFirebaseServiceAccount();
    if (!creds) {
      return NextResponse.json(
        {
          error:
            "Firebase Server Credentials (FIREBASE_SERVICE_ACCOUNT_JSON) are not set in server .env.local yet. Download Service Account JSON from Firebase Console (ssczone-app-push -> Project Settings -> Service accounts) and add it to .env.local.",
        },
        { status: 412 }
      );
    }

    const accessToken = await fetchGoogleFcmAccessToken(creds);
    const safeTopic = topic.replace(/[^a-zA-Z0-9-_.~%]/g, "_") || "all_users";

    const fcmPayload = {
      message: {
        ...(targetToken ? { token: targetToken } : { topic: safeTopic }),
        notification: {
          title,
          body: message,
        },
        data: {
          title,
          body: message,
          actionType,
          actionTarget,
        },
        android: {
          priority: "HIGH",
          ttl: "86400s",
          notification: {
            icon: "ic_notification",
            color: "#1e40af",
            channel_id: "ssczone_updates",
            sound: "default",
            default_sound: true,
            default_vibrate_timings: true,
            notification_priority: "PRIORITY_MAX",
            visibility: "PUBLIC",
          },
        },
      },
    };

    const fcmRes = await fetch(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(creds.projectId)}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fcmPayload),
      }
    );

    const fcmJson = await fcmRes.json().catch(() => ({}));
    if (!fcmRes.ok) {
      return NextResponse.json(
        { error: fcmJson?.error?.message || `FCM Error (${fcmRes.status})` },
        { status: 502 }
      );
    }

    const nowIso = new Date().toISOString();
    const { data: histRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", HISTORY_SETTINGS_KEY)
      .maybeSingle();

    const prevHistory = Array.isArray(histRow?.value) ? histRow.value : [];
    const nextHistory = [
      {
        id: `push_${Date.now()}`,
        title,
        body: message,
        topic: targetToken ? "test_device" : safeTopic,
        actionType,
        actionTarget,
        fcmMessageId: fcmJson?.name || "",
        sentAt: nowIso,
      },
      ...prevHistory,
    ].slice(0, 30);

    await supabaseAdmin.from("site_settings").upsert(
      { key: HISTORY_SETTINGS_KEY, value: nextHistory, updated_at: nowIso },
      { onConflict: "key" }
    );

    if (alsoAddToFeed) {
      const { data: cfgRow } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "mobile_app_config")
        .maybeSingle();
      const merged = mergeMobileAppConfig(cfgRow?.value);
      merged.notificationsFeed.enabled = true;
      merged.notificationsFeed.items = [
        {
          id: `notif_${Date.now()}`,
          icon: "🔔",
          title,
          subtitle: message,
          badge: "PUSH",
          group: "Today" as const,
          unread: true,
          actionType: (actionType as any) || "papers",
          actionUrl: actionType === "url" ? actionTarget : undefined,
          active: true,
          createdAt: nowIso,
        },
        ...(merged.notificationsFeed.items || []),
      ].slice(0, 30);
      merged.updatedAt = nowIso;
      await supabaseAdmin.from("site_settings").upsert(
        { key: "mobile_app_config", value: merged, updated_at: nowIso },
        { onConflict: "key" }
      );
    }

    return NextResponse.json({
      success: true,
      messageName: fcmJson?.name || null,
      topic: targetToken ? "test_device" : safeTopic,
      history: nextHistory,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to send FCM push notification" },
      { status: 500 }
    );
  }
}
