import { NextRequest, NextResponse } from "next/server";
import {
  getVocabConfigAsync,
  getVocabItemsAsync,
  getVocabDailyQuizAsync,
  selectDailyRotatedItems,
} from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const typeFilter = (sp.get("type") || "").trim().toLowerCase();
    const q = (sp.get("q") || "").trim();
    const mode = sp.get("mode") === "full" ? "full" : "auto";
    const offset = Math.max(0, Number(sp.get("offset") || 0) || 0);
    const limit = Math.max(0, Math.min(500, Number(sp.get("limit") || 0) || 0));

    const [config, allItems, allQuiz] = await Promise.all([
      getVocabConfigAsync(),
      getVocabItemsAsync(),
      getVocabDailyQuizAsync(),
    ]);
    const result = selectDailyRotatedItems(allItems, config, {
      typeFilter,
      q,
      mode,
      offset,
      limit,
    });
    const dailyQuizItems = allQuiz.filter((x) => x && x.active !== false);

    return NextResponse.json(
      {
        success: true,
        config,
        total: result.items.length,
        items: result.items,
        dailyQuizItems,
        meta: {
          dateKey: result.dateKey,
          rotationMode: config.rotation?.mode || "daily_random",
          isRotated: result.isRotated,
          totalMaster: result.totalMaster,
          matchedTotal: result.matchedTotal,
          countsByType: result.countsByType,
        },
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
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
