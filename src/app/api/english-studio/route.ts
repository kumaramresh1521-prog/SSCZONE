import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  deletePassageFromCF,
  deleteWordFromCF,
  fetchDictionaryWordsFromCF,
  fetchEnglishStudioFromCF,
  fetchPassagesFromCF,
  upsertPassageToCF,
  upsertWordToCF,
} from "@/lib/english-cf-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const isAdminView = sp.get("admin") === "1";

    if (isAdminView) {
      const authError = await requireAdmin(req);
      if (authError) return authError;
      const letter = sp.get("letter") || "";
      const category = sp.get("category") || "";
      const q = sp.get("q") || "";
      const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(sp.get("limit") || "25", 10) || 25));

      const [wordsData, passages] = await Promise.all([
        fetchDictionaryWordsFromCF({ letter, category, q, page, limit, includeDrafts: true }),
        fetchPassagesFromCF(true),
      ]);
      return NextResponse.json(
        {
          success: true,
          source: wordsData.source,
          words: wordsData.items,
          totalWords: wordsData.total,
          page: wordsData.page,
          totalPages: wordsData.totalPages,
          letterCounts: wordsData.letterCounts,
          passages,
          totalPassages: passages.length,
        },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const studio = await fetchEnglishStudioFromCF(100, false);
    return NextResponse.json(
      {
        success: true,
        source: studio.source,
        words: studio.words,
        passages: studio.passages,
        totalWords: studio.totalWords,
        totalPassages: studio.totalPassages,
        letterCounts: studio.letterCounts,
      },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=120" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load English Studio content";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    if (body?.type === "word" && body?.data) {
      const result = await upsertWordToCF(body.data);
      return NextResponse.json({ success: true, ...result, message: "Word saved to Cloudflare D1!" });
    }
    if (body?.type === "passage" && body?.data) {
      const result = await upsertPassageToCF(body.data);
      return NextResponse.json({ success: true, ...result, message: "Passage saved to Cloudflare D1!" });
    }
    return NextResponse.json({ error: "Expected { type: 'word'|'passage', data }" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save to Cloudflare D1";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const sp = req.nextUrl.searchParams;
    const type = sp.get("type");
    if (type === "word") {
      const slug = sp.get("slug") || "";
      if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });
      const result = await deleteWordFromCF(slug);
      return NextResponse.json({ success: true, ...result });
    }
    if (type === "passage") {
      const id = sp.get("id") || "";
      if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      const result = await deletePassageFromCF(id);
      return NextResponse.json({ success: true, ...result });
    }
    return NextResponse.json({ error: "Invalid delete type" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
