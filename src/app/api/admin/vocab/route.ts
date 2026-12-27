import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  getVocabConfigAsync,
  saveVocabConfigAsync,
  getVocabItemsAsync,
  saveVocabItemsAsync,
  type VocabConfig,
  type VocabItem,
  type VocabType,
} from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const [config, items] = await Promise.all([getVocabConfigAsync(), getVocabItemsAsync()]);
  return NextResponse.json(
    { success: true, config, items },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const term = String(body?.term || "").trim();
    const meaningEn = String(body?.meaning_en || "").trim();
    if (!term || !meaningEn) {
      return NextResponse.json(
        { error: "Term and English meaning are required." },
        { status: 400 }
      );
    }

    const type: VocabType =
      body?.type === "ows" || body?.type === "syn_ant" ? body.type : "idiom";

    const items = await getVocabItemsAsync();
    const id = body?.id
      ? String(body.id)
      : `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const idx = items.findIndex((x) => x.id === id);

    const todayIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const entry: VocabItem = {
      id,
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(body?.date || ""))
        ? String(body.date)
        : todayIst,
      type,
      pos: body?.pos ? String(body.pos).trim() : undefined,
      term,
      meaning_en: meaningEn,
      meaning_hi: String(body?.meaning_hi || "").trim(),
      trick: body?.trick ? String(body.trick).trim() : undefined,
      extra: body?.extra ? String(body.extra).trim() : undefined,
      example: body?.example ? String(body.example).trim() : undefined,
      is_pinned: Boolean(body?.is_pinned),
      active: body?.active !== false,
      updated_at: new Date().toISOString(),
    };

    if (idx >= 0) items[idx] = entry;
    else items.unshift(entry);

    await saveVocabItemsAsync(items);
    return NextResponse.json({ success: true, item: entry });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Save failed" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<VocabConfig>;
    const current = await getVocabConfigAsync();
    const next: VocabConfig = {
      ...current,
      enabled: typeof body.enabled === "boolean" ? body.enabled : current.enabled,
      renderMode: body.renderMode === "webview" ? "webview" : "native",
      headerTitle: String(body.headerTitle || current.headerTitle).trim() || "Daily Vocabulary",
      subtitle: String(body.subtitle || current.subtitle).trim(),
      showHindi: typeof body.showHindi === "boolean" ? body.showHindi : current.showHindi,
      showExamples: typeof body.showExamples === "boolean" ? body.showExamples : current.showExamples,
      showDateStrip: typeof body.showDateStrip === "boolean" ? body.showDateStrip : current.showDateStrip,
      showTricks: typeof body.showTricks === "boolean" ? body.showTricks : current.showTricks,
      showQuizButton: typeof body.showQuizButton === "boolean" ? body.showQuizButton : current.showQuizButton,
      adEnabled: typeof body.adEnabled === "boolean" ? body.adEnabled : current.adEnabled,
      adEvery: Math.min(20, Math.max(4, Number(body.adEvery ?? current.adEvery))),
    };
    await saveVocabConfigAsync(next);
    return NextResponse.json({ success: true, config: next });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Config save failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const id = String(body?.id || "");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const items = await getVocabItemsAsync();
    const idx = items.findIndex((x) => x.id === id);
    if (idx === -1) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    items[idx] = {
      ...items[idx],
      active: typeof body.active === "boolean" ? body.active : items[idx].active,
      is_pinned: typeof body.is_pinned === "boolean" ? body.is_pinned : items[idx].is_pinned,
      updated_at: new Date().toISOString(),
    };
    await saveVocabItemsAsync(items);
    return NextResponse.json({ success: true, item: items[idx] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const items = await getVocabItemsAsync();
  const next = items.filter((x) => x.id !== id);
  await saveVocabItemsAsync(next);
  return NextResponse.json({ success: true, remaining: next.length });
}
