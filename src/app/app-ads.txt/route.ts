import { NextResponse } from "next/server";
import { getAdsConfigAsync } from "@/lib/ads-store";
import { extractAdsenseClientId, getPublishedSeoConfigAsync } from "@/lib/seo-store";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const FALLBACK_ADMOB_PUB_ID = "pub-3064744425238025";

export async function GET() {
  try {
    const [seo, ads, mobileCfgRes] = await Promise.all([
      getPublishedSeoConfigAsync(),
      getAdsConfigAsync(),
      supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "mobile_app_config")
        .maybeSingle(),
    ]);

    const configuredMobilePub = String(
      mobileCfgRes?.data?.value?.adsControl?.admob?.publisherId || ""
    ).trim();
    const clientId = extractAdsenseClientId(
      configuredMobilePub ||
        ads.publisherId ||
        seo.verification?.adsenseId ||
        process.env.NEXT_PUBLIC_ADSENSE_ID ||
        FALLBACK_ADMOB_PUB_ID
    );

    const rawId = (clientId || FALLBACK_ADMOB_PUB_ID).replace(/^ca-/i, "");
    const pubNumericId = rawId.startsWith("pub-") ? rawId : `pub-${rawId}`;
    const body = `google.com, ${pubNumericId}, DIRECT, f08c47fec0942fa0\n`;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse(`google.com, ${FALLBACK_ADMOB_PUB_ID}, DIRECT, f08c47fec0942fa0\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }
}
