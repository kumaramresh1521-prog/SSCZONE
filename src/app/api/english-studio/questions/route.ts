import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  bulkUpsertQuestionsToCF,
  deleteQuestionFromCF,
  fetchCustomQuestionsFromCF,
  upsertQuestionToCF,
} from "@/lib/english-cf-client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const includeDrafts = req.nextUrl.searchParams.get("admin") === "1";
  if (includeDrafts) {
    const authError = await requireAdmin(req);
    if (authError) return authError;
  }
  const items = await fetchCustomQuestionsFromCF(includeDrafts);
  return NextResponse.json({ success: true, items, total: items.length }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;
  try {
    const body = await req.json();
    if (Array.isArray(body?.questions)) {
      const result = await bulkUpsertQuestionsToCF(body.questions);
      return NextResponse.json({ success: true, ...result });
    }
    const result = await upsertQuestionToCF(body?.question || body);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save question";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Missing question id" }, { status: 400 });
    const result = await deleteQuestionFromCF(id);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
