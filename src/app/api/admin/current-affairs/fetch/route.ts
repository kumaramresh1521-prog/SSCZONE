import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  getCaCardsAsync,
  saveCaCardsAsync,
  getCaConfigAsync,
} from "@/lib/current-affairs-store";
import { fetchOfficialCurrentAffairsDrafts } from "@/lib/current-affairs-fetcher";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const [config, existing] = await Promise.all([getCaConfigAsync(), getCaCardsAsync()]);
    const result = await fetchOfficialCurrentAffairsDrafts(
      existing,
      config.autoApproveOfficialScore
    );

    if (result.added.length > 0) {
      await saveCaCardsAsync([...result.added, ...existing]);
    }

    return NextResponse.json({
      success: true,
      addedCount: result.added.length,
      skippedLowScore: result.skippedLowScore,
      skippedDuplicate: result.skippedDuplicate,
      usedAiRewrite: result.usedAiRewrite,
      sourcesChecked: result.sourcesChecked,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch official feeds" },
      { status: 500 }
    );
  }
}
