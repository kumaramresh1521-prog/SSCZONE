import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { bulkUpsertPassagesToCF, bulkUpsertWordsToCF } from "@/lib/english-cf-client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const words = Array.isArray(body?.words) ? body.words : [];
    const passages = Array.isArray(body?.passages) ? body.passages : [];

    if (words.length === 0 && passages.length === 0) {
      return NextResponse.json({ error: "Provide a non-empty words or passages array." }, { status: 400 });
    }
    if (words.length > 2000) {
      return NextResponse.json({ error: "Upload up to 2,000 words per import request." }, { status: 400 });
    }
    if (passages.length > 200) {
      return NextResponse.json({ error: "Upload up to 200 passages per import request." }, { status: 400 });
    }

    const result: {
      success: boolean;
      words?: { upserted: number; skipped: number; batches: number };
      passages?: { upserted: number; skipped: number; batches: number };
      message: string;
    } = {
      success: true,
      message: "Imported to Cloudflare D1!",
    };

    if (words.length > 0) {
      result.words = await bulkUpsertWordsToCF(words);
    }
    if (passages.length > 0) {
      result.passages = await bulkUpsertPassagesToCF(passages);
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Bulk import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
