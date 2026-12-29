import { NextRequest, NextResponse } from "next/server";
import {
  getVocabConfigAsync,
  getVocabItemsAsync,
  getVocabDailyQuizAsync,
  getVocabDailyQuizSetsAsync,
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

    const [config, allItems, allQuiz, allQuizSets] = await Promise.all([
      getVocabConfigAsync(),
      getVocabItemsAsync(),
      getVocabDailyQuizAsync(),
      getVocabDailyQuizSetsAsync(),
    ]);
    const result = selectDailyRotatedItems(allItems, config, {
      typeFilter,
      q,
      mode,
      offset,
      limit,
    });
    const dailyQuizItems = allQuiz.filter((x) => x && x.active !== false);
    const dailyQuizSets = allQuizSets.map((s) => ({
      ...s,
      questions: s.questions.filter((x) => x && x.active !== false),
    })).filter((s) => s.questions.length > 0);

    return NextResponse.json(
      {
        success: true,
        config,
        total: result.items.length,
        items: result.items,
        dailyQuizItems,
        dailyQuizSets,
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
