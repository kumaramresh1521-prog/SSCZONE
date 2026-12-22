import { NextRequest, NextResponse } from "next/server";
import { fetchDictionaryWordsFromCF } from "@/lib/english-cf-client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const letter = (sp.get("letter") || "").trim();
  const category = (sp.get("category") || "").trim();
  const q = (sp.get("q") || "").trim();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(sp.get("limit") || "48", 10) || 48));

  const data = await fetchDictionaryWordsFromCF({
    letter,
    category,
    q,
    page,
    limit,
    includeDrafts: false,
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": q ? "no-store" : "public, max-age=60, s-maxage=300",
    },
  });
}
