import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

const DEFAULT_GA4_PROPERTY_ID = "571491405";
const CACHE_TTL_MS = 60 * 1000; // 60s memory cache to keep GA4 Data API fast & well within quota

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

interface Ga4Payload {
  fetchedAt: string;
  propertyId: string;
  realtime30m: number;
  today: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number };
  last7d: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number };
  last30d: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number; eventCount: number };
  dailyTrend: Array<{ date: string; activeUsers: number; newUsers: number; sessions: number }>;
  byVersion: Array<{ version: string; activeUsers: number; newUsers: number }>;
  byCity: Array<{ city: string; region: string; activeUsers: number }>;
  byScreen: Array<{ screen: string; views: number; activeUsers: number; engagementSec: number }>;
  byEvent: Array<{ event: string; count: number; activeUsers: number }>;
  byDevice: Array<{ model: string; activeUsers: number }>;
}

let cachedData: { expiresAt: number; payload: Ga4Payload } | null = null;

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

async function fetchGoogleAnalyticsAccessToken(creds: ServiceAccountCreds): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3500,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = base64Url(signer.sign(creds.privateKey));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signingInput}.${signature}`,
    }).toString(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.access_token) {
    throw new Error(json?.error_description || json?.error || "Failed to obtain Google OAuth token");
  }
  return String(json.access_token);
}

function num(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function fmtDateIso(yyyymmdd: string): string {
  if (/^\d{8}$/.test(yyyymmdd)) {
    return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
  }
  return yyyymmdd;
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";
  if (!forceRefresh && cachedData && cachedData.expiresAt > Date.now()) {
    return NextResponse.json(cachedData.payload, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  }

  try {
    const creds = resolveFirebaseServiceAccount();
    if (!creds) {
      return NextResponse.json(
        { error: "Firebase service account not configured on server." },
        { status: 412 }
      );
    }

    const propertyId = (process.env.GA4_PROPERTY_ID || DEFAULT_GA4_PROPERTY_ID).trim();
    const accessToken = await fetchGoogleAnalyticsAccessToken(creds);
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };
    const baseUrl = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      propertyId
    )}`;

    const runReport = async (body: Record<string, any>) => {
      const r = await fetch(`${baseUrl}:runReport`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const errText = await r.text().catch(() => "");
        throw new Error(`GA4 report error (${r.status}): ${errText.slice(0, 240)}`);
      }
      return r.json();
    };

    const runRealtime = async (body: Record<string, any>) => {
      const r = await fetch(`${baseUrl}:runRealtimeReport`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      if (!r.ok) return { rows: [] };
      return r.json();
    };

    const [rt, sumToday, sum7, sum30, byDate, byVersion, byCity, byScreen, byEvent, byDevice] =
      await Promise.all([
        runRealtime({ metrics: [{ name: "activeUsers" }] }),
        runReport({
          dateRanges: [{ startDate: "today", endDate: "today" }],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
            { name: "userEngagementDuration" },
          ],
        }),
        runReport({
          dateRanges: [{ startDate: "6daysAgo", endDate: "today" }],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
            { name: "userEngagementDuration" },
          ],
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
            { name: "userEngagementDuration" },
            { name: "eventCount" },
          ],
        }),
        runReport({
          dateRanges: [{ startDate: "13daysAgo", endDate: "today" }],
          dimensions: [{ name: "date" }],
          metrics: [{ name: "activeUsers" }, { name: "newUsers" }, { name: "sessions" }],
          orderBys: [{ dimension: { dimensionName: "date" }, desc: false }],
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          dimensions: [{ name: "appVersion" }],
          metrics: [{ name: "activeUsers" }, { name: "newUsers" }],
          orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
          limit: 10,
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          dimensions: [{ name: "city" }, { name: "region" }],
          metrics: [{ name: "activeUsers" }],
          orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
          limit: 10,
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          dimensions: [{ name: "unifiedScreenName" }],
          metrics: [
            { name: "screenPageViews" },
            { name: "activeUsers" },
            { name: "userEngagementDuration" },
          ],
          orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
          limit: 12,
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          dimensions: [{ name: "eventName" }],
          metrics: [{ name: "eventCount" }, { name: "activeUsers" }],
          orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
          limit: 15,
        }),
        runReport({
          dateRanges: [{ startDate: "29daysAgo", endDate: "today" }],
          dimensions: [{ name: "mobileDeviceModel" }],
          metrics: [{ name: "activeUsers" }],
          orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
          limit: 8,
        }),
      ]);

    const firstMetrics = (rep: any) => rep?.rows?.[0]?.metricValues || [];
    const tm = firstMetrics(sumToday);
    const s7 = firstMetrics(sum7);
    const s30 = firstMetrics(sum30);

    const payload: Ga4Payload = {
      fetchedAt: new Date().toISOString(),
      propertyId,
      realtime30m: num(rt?.rows?.[0]?.metricValues?.[0]?.value),
      today: {
        activeUsers: num(tm[0]?.value),
        newUsers: num(tm[1]?.value),
        sessions: num(tm[2]?.value),
        screenViews: num(tm[3]?.value),
        engagementSec: Math.round(num(tm[4]?.value)),
      },
      last7d: {
        activeUsers: num(s7[0]?.value),
        newUsers: num(s7[1]?.value),
        sessions: num(s7[2]?.value),
        screenViews: num(s7[3]?.value),
        engagementSec: Math.round(num(s7[4]?.value)),
      },
      last30d: {
        activeUsers: num(s30[0]?.value),
        newUsers: num(s30[1]?.value),
        sessions: num(s30[2]?.value),
        screenViews: num(s30[3]?.value),
        engagementSec: Math.round(num(s30[4]?.value)),
        eventCount: num(s30[5]?.value),
      },
      dailyTrend: (byDate?.rows || []).map((row: any) => ({
        date: fmtDateIso(String(row?.dimensionValues?.[0]?.value || "")),
        activeUsers: num(row?.metricValues?.[0]?.value),
        newUsers: num(row?.metricValues?.[1]?.value),
        sessions: num(row?.metricValues?.[2]?.value),
      })),
      byVersion: (byVersion?.rows || [])
        .map((row: any) => ({
          version: String(row?.dimensionValues?.[0]?.value || "").trim(),
          activeUsers: num(row?.metricValues?.[0]?.value),
          newUsers: num(row?.metricValues?.[1]?.value),
        }))
        .filter((x: any) => x.version),
      byCity: (byCity?.rows || [])
        .map((row: any) => ({
          city: String(row?.dimensionValues?.[0]?.value || "").trim(),
          region: String(row?.dimensionValues?.[1]?.value || "").trim(),
          activeUsers: num(row?.metricValues?.[0]?.value),
        }))
        .filter((x: any) => x.city),
      byScreen: (byScreen?.rows || [])
        .map((row: any) => ({
          screen: String(row?.dimensionValues?.[0]?.value || "").trim(),
          views: num(row?.metricValues?.[0]?.value),
          activeUsers: num(row?.metricValues?.[1]?.value),
          engagementSec: Math.round(num(row?.metricValues?.[2]?.value)),
        }))
        .filter((x: any) => x.screen),
      byEvent: (byEvent?.rows || []).map((row: any) => ({
        event: String(row?.dimensionValues?.[0]?.value || "").trim(),
        count: num(row?.metricValues?.[0]?.value),
        activeUsers: num(row?.metricValues?.[1]?.value),
      })),
      byDevice: (byDevice?.rows || [])
        .map((row: any) => ({
          model: String(row?.dimensionValues?.[0]?.value || "").trim(),
          activeUsers: num(row?.metricValues?.[0]?.value),
        }))
        .filter((x: any) => x.model),
    };

    cachedData = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load Firebase Analytics data" },
      { status: 500 }
    );
  }
}
