import crypto from "crypto";
import { sendNotification, setVapidDetails } from "web-push";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  getVapidConfig,
  readWebPushSubscriptionsMap,
  type StoredWebPushSubscription,
} from "@/lib/web-push-server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const ADMIN_LIVE_ALERTS_KEY = "admin_live_alerts";
export const REPORT_RESOLUTIONS_KEY = "report_resolutions";
export const WEB_LIVE_TELEMETRY_KEY = "web_live_telemetry";

export const DEFAULT_LIVE_THRESHOLD = 5;
const ALERT_COOLDOWN_MS = 30 * 60 * 1000;
const LIVE_15M_MS = 15 * 60 * 1000;
const LIVE_60M_MS = 60 * 60 * 1000;

export interface AdminLiveAlertEntry {
  id: string;
  totalLive15m: number;
  appLive15m: number;
  webLive15m: number;
  threshold: number;
  message: string;
  triggeredAt: string;
  read: boolean;
  appPushSent: number;
  webPushSent: number;
}

export interface AdminLiveAlertsState {
  threshold: number;
  cooldownMinutes: number;
  lastAlertAt: string | null;
  alerts: AdminLiveAlertEntry[];
}

export interface ReportResolutionMeta {
  reportId: string;
  adminNote: string;
  resolvedAt: string;
  userId: string | null;
  appSent: number;
  webSent: number;
}

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function resolveFirebaseCreds(): ServiceAccountCreds | null {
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

async function getFcmAccessToken(creds: ServiceAccountCreds): Promise<string> {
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
  const sig = base64Url(signer.sign(creds.privateKey));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signingInput}.${sig}`,
    }).toString(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.access_token) {
    throw new Error("FCM OAuth failed");
  }
  return String(json.access_token);
}

export async function sendFcmToTokens(
  tokens: string[],
  payload: {
    title: string;
    body: string;
    actionType?: string;
    actionTarget?: string;
    tag?: string;
  }
): Promise<{ sent: number; failed: number }> {
  const uniqueTokens = Array.from(new Set(tokens.map((t) => t.trim()).filter(Boolean)));
  if (uniqueTokens.length === 0) return { sent: 0, failed: 0 };

  const creds = resolveFirebaseCreds();
  if (!creds) return { sent: 0, failed: uniqueTokens.length };

  let accessToken = "";
  try {
    accessToken = await getFcmAccessToken(creds);
  } catch {
    return { sent: 0, failed: uniqueTokens.length };
  }

  let sent = 0;
  let failed = 0;
  const tag = payload.tag || `ssczone_${Date.now()}`;
  const actionType = payload.actionType || "home";
  const actionTarget = payload.actionTarget || "";

  await Promise.all(
    uniqueTokens.map(async (token) => {
      try {
        const res = await fetch(
          `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(creds.projectId)}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: {
                token,
                notification: { title: payload.title, body: payload.body },
                data: {
                  title: payload.title,
                  body: payload.body,
                  actionType,
                  actionTarget,
                  tag,
                },
                android: {
                  priority: "HIGH",
                  collapse_key: tag,
                  ttl: "86400s",
                  notification: {
                    tag,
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
            }),
          }
        );
        if (res.ok) sent += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    })
  );

  return { sent, failed };
}

export async function sendWebPushToEntries(
  entries: Array<[string, StoredWebPushSubscription]>,
  payload: { title: string; body: string; url?: string; tag?: string }
): Promise<{ sent: number; failed: number; removedExpired: number }> {
  if (entries.length === 0) return { sent: 0, failed: 0, removedExpired: 0 };
  const vapid = getVapidConfig();
  if (!vapid.configured) return { sent: 0, failed: entries.length, removedExpired: 0 };

  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const safeUrl =
    payload.url && (payload.url.startsWith("/") || /^https?:\/\//i.test(payload.url))
      ? payload.url
      : "/";
  const bodyStr = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: safeUrl,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: payload.tag || `ssczone_${Date.now()}`,
  });

  let sent = 0;
  let failed = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    entries.map(async ([id, sub]) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            expirationTime: sub.expirationTime ?? null,
            keys: sub.keys,
          },
          bodyStr,
          { TTL: 86400 }
        );
        sent += 1;
      } catch (err: any) {
        const code = Number(err?.statusCode || 0);
        if (code === 404 || code === 410) expiredIds.push(id);
        else failed += 1;
      }
    })
  );

  if (expiredIds.length > 0) {
    try {
      const fullMap = await readWebPushSubscriptionsMap();
      for (const id of expiredIds) delete fullMap[id];
      await supabaseAdmin.from("site_settings").upsert(
        {
          key: "web_push_subscriptions",
          value: fullMap,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch {}
  }

  return { sent, failed, removedExpired: expiredIds.length };
}

export async function notifyUserById(
  userId: string,
  payload: { title: string; body: string; url?: string; tag?: string }
): Promise<{ appSent: number; webSent: number }> {
  if (!userId) return { appSent: 0, webSent: 0 };

  const [devRes, webMap] = await Promise.all([
    supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "mobile_push_devices")
      .maybeSingle(),
    readWebPushSubscriptionsMap(),
  ]);

  const rawDevs =
    devRes.data?.value && typeof devRes.data.value === "object"
      ? (devRes.data.value as Record<string, any>)
      : {};

  const appTokens = Object.values(rawDevs)
    .filter((d) => d && String(d.userId || "") === userId && typeof d.token === "string")
    .map((d) => String(d.token));

  const webEntries = Object.entries(webMap).filter(
    ([, sub]) => sub && String(sub.userId || "") === userId
  );

  const [fcmRes, webRes] = await Promise.all([
    sendFcmToTokens(appTokens, {
      title: payload.title,
      body: payload.body,
      actionType: payload.url ? "url" : "home",
      actionTarget: payload.url || "",
      tag: payload.tag,
    }),
    sendWebPushToEntries(webEntries, payload),
  ]);

  return { appSent: fcmRes.sent, webSent: webRes.sent };
}

export async function getAdminLiveAlertsState(): Promise<AdminLiveAlertsState> {
  const { data } = await supabaseAdmin
    .from("site_settings")
    .select("value")
    .eq("key", ADMIN_LIVE_ALERTS_KEY)
    .maybeSingle();

  const raw = data?.value && typeof data.value === "object" ? (data.value as any) : {};
  return {
    threshold: Math.max(1, Number(raw.threshold || DEFAULT_LIVE_THRESHOLD)),
    cooldownMinutes: Math.max(5, Number(raw.cooldownMinutes || 30)),
    lastAlertAt: raw.lastAlertAt || null,
    alerts: Array.isArray(raw.alerts) ? raw.alerts : [],
  };
}

export async function computeCurrentLiveCounts(): Promise<{
  appLive15m: number;
  appLive60m: number;
  webLive15m: number;
  webLive60m: number;
  webLoggedIn15m: number;
  totalLive15m: number;
}> {
  const nowMs = Date.now();
  const [appRes, webRes] = await Promise.all([
    supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "mobile_app_telemetry")
      .maybeSingle(),
    supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", WEB_LIVE_TELEMETRY_KEY)
      .maybeSingle(),
  ]);

  const appActive =
    appRes.data?.value?.activeNowHashes &&
    typeof appRes.data.value.activeNowHashes === "object"
      ? (appRes.data.value.activeNowHashes as Record<string, number>)
      : {};
  let appLive15m = 0;
  let appLive60m = 0;
  for (const ts of Object.values(appActive)) {
    if (typeof ts !== "number") continue;
    const age = nowMs - ts;
    if (age <= LIVE_60M_MS) appLive60m += 1;
    if (age <= LIVE_15M_MS) appLive15m += 1;
  }

  const webActive =
    webRes.data?.value?.activeNowSessions &&
    typeof webRes.data.value.activeNowSessions === "object"
      ? (webRes.data.value.activeNowSessions as Record<string, any>)
      : {};
  let webLive15m = 0;
  let webLive60m = 0;
  let webLoggedIn15m = 0;
  for (const sess of Object.values(webActive)) {
    const ts = typeof sess === "number" ? sess : Number(sess?.ts || 0);
    if (!ts) continue;
    const age = nowMs - ts;
    if (age <= LIVE_60M_MS) webLive60m += 1;
    if (age <= LIVE_15M_MS) {
      webLive15m += 1;
      if (sess && typeof sess === "object" && sess.userId) webLoggedIn15m += 1;
    }
  }

  return {
    appLive15m,
    appLive60m,
    webLive15m,
    webLive60m,
    webLoggedIn15m,
    totalLive15m: appLive15m + webLive15m,
  };
}

export async function recordAndCheckLiveUsersAlert(): Promise<{
  triggered: boolean;
  totalLive15m: number;
  appLive15m: number;
  webLive15m: number;
}> {
  const counts = await computeCurrentLiveCounts();
  const state = await getAdminLiveAlertsState();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (counts.totalLive15m < state.threshold) {
    return {
      triggered: false,
      totalLive15m: counts.totalLive15m,
      appLive15m: counts.appLive15m,
      webLive15m: counts.webLive15m,
    };
  }

  const cooldownMs = Math.max(ALERT_COOLDOWN_MS, state.cooldownMinutes * 60 * 1000);
  const lastAlertMs = state.lastAlertAt ? new Date(state.lastAlertAt).getTime() : 0;
  if (lastAlertMs && nowMs - lastAlertMs < cooldownMs) {
    return {
      triggered: false,
      totalLive15m: counts.totalLive15m,
      appLive15m: counts.appLive15m,
      webLive15m: counts.webLive15m,
    };
  }

  const title = `${counts.totalLive15m}+ Live Users Active Now`;
  const message = `${counts.totalLive15m} active users right now (${counts.appLive15m} App + ${counts.webLive15m} Web). Open Telemetry to inspect live activity.`;

  // Best-effort push to Admin devices / browsers
  let appPushSent = 0;
  let webPushSent = 0;
  try {
    const [{ data: adminRows }, devRes, webMap] = await Promise.all([
      supabaseAdmin.from("profiles").select("id").eq("is_admin", true),
      supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "mobile_push_devices")
        .maybeSingle(),
      readWebPushSubscriptionsMap(),
    ]);

    const adminIds = new Set((adminRows || []).map((r: any) => String(r.id)));
    const rawDevs =
      devRes.data?.value && typeof devRes.data.value === "object"
        ? (devRes.data.value as Record<string, any>)
        : {};
    const adminAppTokens = Object.values(rawDevs)
      .filter((d) => d && d.userId && adminIds.has(String(d.userId)) && typeof d.token === "string")
      .map((d) => String(d.token));

    const adminWebEntries = Object.entries(webMap).filter(
      ([, s]) => s && (s.isAdmin === true || (s.userId && adminIds.has(String(s.userId))))
    );

    const tag = `live_users_${Math.floor(nowMs / cooldownMs)}`;
    const [fRes, wRes] = await Promise.all([
      sendFcmToTokens(adminAppTokens, {
        title,
        body: message,
        actionType: "home",
        tag,
      }),
      sendWebPushToEntries(adminWebEntries, {
        title,
        body: message,
        url: "/admin/mobile-app",
        tag,
      }),
    ]);
    appPushSent = fRes.sent;
    webPushSent = wRes.sent;
  } catch {}

  const entry: AdminLiveAlertEntry = {
    id: `live_alert_${nowMs}`,
    totalLive15m: counts.totalLive15m,
    appLive15m: counts.appLive15m,
    webLive15m: counts.webLive15m,
    threshold: state.threshold,
    message,
    triggeredAt: nowIso,
    read: false,
    appPushSent,
    webPushSent,
  };

  const nextState: AdminLiveAlertsState = {
    threshold: state.threshold,
    cooldownMinutes: state.cooldownMinutes,
    lastAlertAt: nowIso,
    alerts: [entry, ...state.alerts].slice(0, 30),
  };

  await supabaseAdmin.from("site_settings").upsert(
    {
      key: ADMIN_LIVE_ALERTS_KEY,
      value: nextState,
      updated_at: nowIso,
    },
    { onConflict: "key" }
  );

  return {
    triggered: true,
    totalLive15m: counts.totalLive15m,
    appLive15m: counts.appLive15m,
    webLive15m: counts.webLive15m,
  };
}
