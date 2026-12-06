import { NextResponse } from "next/server";
import { getAdsConfigAsync } from "@/lib/ads-store";
import { extractAdsenseClientId, getPublishedSeoConfigAsync } from "@/lib/seo-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [config, seo] = await Promise.all([
      getAdsConfigAsync(),
      getPublishedSeoConfigAsync(),
    ]);
    const resolvedPubId = extractAdsenseClientId(
      config.publisherId || seo.verification?.adsenseId || process.env.NEXT_PUBLIC_ADSENSE_ID
    );
    const enrichedConfig = {
      ...config,
      publisherId: resolvedPubId,
    };
    return NextResponse.json({ success: true, config: enrichedConfig }, {
      headers: { "Cache-Control": "no-store, max-age=0" }
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load ads config" },
      { status: 500 }
    );
  }
}
