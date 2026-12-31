import crypto from "crypto";
import { sendNotification, setVapidDetails } from "web-push";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SUBSCRIPTIONS_KEY = "web_push_subscriptions";
const HISTORY_KEY = "web_push_history";
const MAX_SUBSCRIPTIONS = 5000;
const MAX_HISTORY = 30;

export interface StoredWebPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceType: "mobile" | "desktop";
  pagePath?: string;
  userId?: string | null;
  isAdmin?: boolean;
  updatedAt: string;
}

export interface WebPushHistoryItem {
  id: string;
  title: string;
  body: string;
  url: string;
  totalTargets: number;
  sentCount: number;
  failedCount: number;
  removedExpired: number;
  sentAt: string;
}

export function getVapidConfig(): {
  configured: boolean;
  publicKey: string;
  privateKey: string;
  subject: string;
} {
  const publicKey = (
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    process.env.VAPID_PUBLIC_KEY ||
    ""
  ).trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (process.env.VAPID_SUBJECT || "mailto:support@ssczone.com").trim();
  return {
    configured: Boolean(publicKey && privateKey),
    publicKey,
    privateKey,
    subject,
  };
}

function hashEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 24);
}

export async function readWebPushSubscriptionsMap(): Promise<
  Record<string, StoredWebPushSubscription>
> {
  const { data } = await supabaseAdmin
    .from("site_settings")
    .select("value")
    .eq("key", SUBSCRIPTIONS_KEY)
    .maybeSingle();

  if (data?.value && typeof data.value === "object" && !Array.isArray(data.value)) {
    return { ...(data.value as Record<string, StoredWebPushSubscription>) };
  }
  return {};
}

export async function saveWebPushSubscription(sub: {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
  pagePath?: string;
  userId?: string | null;
  isAdmin?: boolean;
}): Promise<{ id: string; totalSubscribers: number }> {
  const id = hashEndpoint(sub.endpoint);
  const ua = sub.userAgent || "";
  const deviceType: "mobile" | "desktop" = /android|iphone|ipad|ipod|mobile/i.test(ua)
    ? "mobile"
    : "desktop";

  const map = await readWebPushSubscriptionsMap();
  const prev = map[id];
  const nowIso = new Date().toISOString();

  map[id] = {
    endpoint: sub.endpoint,
    expirationTime: sub.expirationTime ?? null,
    keys: {
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    },
    deviceType,
    pagePath: (sub.pagePath || "/").slice(0, 120),
    userId: sub.userId !== undefined ? sub.userId : prev?.userId ?? null,
    isAdmin: sub.isAdmin !== undefined ? sub.isAdmin : prev?.isAdmin ?? false,
    updatedAt: nowIso,
  };

  const entries = Object.entries(map);
  let toStore: Record<string, StoredWebPushSubscription> = map;
  if (entries.length > MAX_SUBSCRIPTIONS) {
    entries.sort(
      (a, b) =>
        new Date(b[1]?.updatedAt || 0).getTime() - new Date(a[1]?.updatedAt || 0).getTime()
    );
    toStore = Object.fromEntries(entries.slice(0, MAX_SUBSCRIPTIONS));
  }

  await supabaseAdmin.from("site_settings").upsert(
    {
      key: SUBSCRIPTIONS_KEY,
      value: toStore,
      updated_at: nowIso,
    },
    { onConflict: "key" }
  );

  return { id, totalSubscribers: Object.keys(toStore).length };
}

export async function removeWebPushSubscription(endpoint: string): Promise<boolean> {
  const id = hashEndpoint(endpoint);
  const map = await readWebPushSubscriptionsMap();
  if (!map[id]) return false;
  delete map[id];

  await supabaseAdmin.from("site_settings").upsert(
    {
      key: SUBSCRIPTIONS_KEY,
      value: map,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  return true;
}

export async function getWebPushStats() {
  const vapid = getVapidConfig();
  const [map, histRes] = await Promise.all([
    readWebPushSubscriptionsMap(),
    supabaseAdmin.from("site_settings").select("value").eq("key", HISTORY_KEY).maybeSingle(),
  ]);

  const values = Object.values(map);
  let mobileCount = 0;
  let desktopCount = 0;
  let last24h = 0;
  const now = Date.now();

  for (const s of values) {
    if (s.deviceType === "mobile") mobileCount += 1;
    else desktopCount += 1;
    const ts = new Date(s.updatedAt || 0).getTime();
    if (now - ts <= 24 * 3600 * 1000) last24h += 1;
  }

  const history: WebPushHistoryItem[] = Array.isArray(histRes.data?.value)
    ? histRes.data.value
    : [];

  return {
    configured: vapid.configured,
    publicKey: vapid.configured ? vapid.publicKey : "",
    totalSubscribers: values.length,
    mobileCount,
    desktopCount,
    last24h,
    history,
  };
}

export async function sendWebPushBroadcast(payload: {
  title: string;
  body: string;
  url?: string;
  image?: string;
  tag?: string;
}): Promise<WebPushHistoryItem> {
  const vapid = getVapidConfig();
  if (!vapid.configured) {
    throw new Error(
      "Web Push VAPID keys missing. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in environment variables."
    );
  }

  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const map = await readWebPushSubscriptionsMap();
  const entries = Object.entries(map);
  const safeUrl =
    payload.url && (payload.url.startsWith("/") || /^https?:\/\//i.test(payload.url))
      ? payload.url.trim()
      : "/";

  const pushBody = JSON.stringify({
    title: payload.title.trim(),
    body: payload.body.trim(),
    url: safeUrl,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    image: payload.image?.trim() || undefined,
    tag: payload.tag || "ssczone-web-push",
  });

  let sentCount = 0;
  let failedCount = 0;
  const expiredIds: string[] = [];

  const BATCH_SIZE = 25;
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ([id, sub]) => {
        try {
          await sendNotification(
            {
              endpoint: sub.endpoint,
              expirationTime: sub.expirationTime ?? null,
              keys: sub.keys,
            },
            pushBody,
            { TTL: 86400 }
          );
          sentCount += 1;
        } catch (err: any) {
          const code = Number(err?.statusCode || 0);
          if (code === 404 || code === 410) {
            expiredIds.push(id);
          } else {
            failedCount += 1;
          }
        }
      })
    );
  }

  const nowIso = new Date().toISOString();
  if (expiredIds.length > 0) {
    for (const id of expiredIds) {
      delete map[id];
    }
    await supabaseAdmin.from("site_settings").upsert(
      {
        key: SUBSCRIPTIONS_KEY,
        value: map,
        updated_at: nowIso,
      },
      { onConflict: "key" }
    );
  }

  const record: WebPushHistoryItem = {
    id: `wpush_${Date.now()}`,
    title: payload.title.trim(),
    body: payload.body.trim(),
    url: safeUrl,
    totalTargets: entries.length,
    sentCount,
    failedCount,
    removedExpired: expiredIds.length,
    sentAt: nowIso,
  };

  const { data: histRow } = await supabaseAdmin
    .from("site_settings")
    .select("value")
    .eq("key", HISTORY_KEY)
    .maybeSingle();

  const prevHist: WebPushHistoryItem[] = Array.isArray(histRow?.value)
    ? histRow.value
    : [];

  await supabaseAdmin.from("site_settings").upsert(
    {
      key: HISTORY_KEY,
      value: [record, ...prevHist].slice(0, MAX_HISTORY),
      updated_at: nowIso,
    },
    { onConflict: "key" }
  );

  return record;
}
