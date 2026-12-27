import { NextRequest, NextResponse } from "next/server";
import { getVocabConfigAsync, getVocabItemsAsync } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const typeFilter = (req.nextUrl.searchParams.get("type") || "").trim().toLowerCase();
    const [config, allItems] = await Promise.all([getVocabConfigAsync(), getVocabItemsAsync()]);

    let items = allItems
      .filter((x) => x.active !== false)
      .sort((a, b) => Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)));

    if (typeFilter && typeFilter !== "all") {
      items = items.filter((x) => x.type === typeFilter);
    }

    return NextResponse.json(
      { success: true, config, total: items.length, items },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load vocab" },
      { status: 500 }
    );
  }
}
