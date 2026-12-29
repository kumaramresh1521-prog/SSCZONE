import { NextRequest, NextResponse } from "next/server";
import { getCaCardsAsync, getCaConfigAsync } from "@/lib/current-affairs-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dateFilter = (searchParams.get("date") || "").trim();
    const categoryFilter = (searchParams.get("category") || "").trim().toLowerCase();
    const highImpactOnly = searchParams.get("highImpact") === "1";

    const [config, allCards] = await Promise.all([
      getCaConfigAsync({ fresh: true }),
      getCaCardsAsync({ fresh: true }),
    ]);
    const enabledCatIds = new Set(
      config.categories.filter((c) => c.active).map((c) => c.id)
    );

    const approvedAll = allCards
      .filter((c) => c.status === "approved" && enabledCatIds.has(c.category))
      .sort((a, b) => {
        const dCmp = String(b.date || "").localeCompare(String(a.date || ""));
        if (dCmp !== 0) return dCmp;
        if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
          return Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
        }
        return Number(b.ssc_score || 0) - Number(a.ssc_score || 0);
      });

    // Date counts across all approved cards (powers Calendar dots!)
    const countsByDate: Record<string, number> = {};
    for (const c of approvedAll) {
      const k = String(c.date || "").slice(0, 10);
      if (k) countsByDate[k] = (countsByDate[k] || 0) + 1;
    }

    let cards = approvedAll;
    if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      cards = cards.filter((c) => c.date === dateFilter);
    }
    if (categoryFilter && categoryFilter !== "all") {
      cards = cards.filter((c) => c.category.toLowerCase() === categoryFilter);
    }
    if (highImpactOnly) {
      cards = cards.filter((c) => Boolean(c.is_high_impact));
    }

    return NextResponse.json(
      {
        success: true,
        config,
        totalApproved: approvedAll.length,
        countsByDate,
        cards,
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load current affairs" },
      { status: 500 }
    );
  }
}
