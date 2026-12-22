import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { fetchEnglishConfigFromCF, saveEnglishConfigToCF } from "@/lib/english-cf-client";
import { mergeEnglishUiConfig } from "@/lib/english-studio-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await fetchEnglishConfigFromCF(true);
  return NextResponse.json({ success: true, config }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;
  try {
    const body = await req.json();
    const merged = mergeEnglishUiConfig(body?.config || body);
    const saved = await saveEnglishConfigToCF(merged);
    return NextResponse.json({ success: true, config: saved.config || merged });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save UI config";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
