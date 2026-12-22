import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  bulkUpsertListItemsToCF,
  deleteListItemFromCF,
  fetchListsFromCF,
  upsertListItemToCF,
} from "@/lib/english-cf-client";
import type { EnglishListType } from "@/lib/english-studio-config";

export const dynamic = "force-dynamic";

const VALID_TYPES = new Set(["idioms", "ows", "phrasal", "pairs", "rules"]);

export async function GET(req: NextRequest) {
  const includeDrafts = req.nextUrl.searchParams.get("admin") === "1";
  if (includeDrafts) {
    const authError = await requireAdmin(req);
    if (authError) return authError;
  }
  const typeParam = (req.nextUrl.searchParams.get("type") || "").toLowerCase();
  const type = VALID_TYPES.has(typeParam) ? (typeParam as EnglishListType) : undefined;
  const items = await fetchListsFromCF(type, includeDrafts);
  return NextResponse.json({ success: true, items, total: items.length }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;
  try {
    const body = await req.json();
    if (Array.isArray(body?.items)) {
      const result = await bulkUpsertListItemsToCF(body.items);
      return NextResponse.json({ success: true, ...result });
    }
    const result = await upsertListItemToCF(body?.item || body);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save list item";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Missing item id" }, { status: 400 });
    const result = await deleteListItemFromCF(id);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
