import { NextResponse } from "next/server";
import { getAdsConfigAsync } from "@/lib/ads-store";
import { extractAdsenseClientId, getPublishedSeoConfigAsync } from "@/lib/seo-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [seo, ads] = await Promise.all([
      getPublishedSeoConfigAsync(),
      getAdsConfigAsync(),
    ]);

    const clientId = extractAdsenseClientId(
      ads.publisherId || seo.verification?.adsenseId || process.env.NEXT_PUBLIC_ADSENSE_ID
    );

    if (!clientId) {
      return new NextResponse("# No AdSense publisher ID configured\n", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    const pubNumericId = clientId.replace(/^ca-/i, "");
    const body = `google.com, ${pubNumericId}, DIRECT, f08c47fec0942fa0\n`;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("# Failed to load ads.txt\n", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
