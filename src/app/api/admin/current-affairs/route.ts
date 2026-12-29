import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  getCaCardsAsync,
  saveCaCardsAsync,
  getCaConfigAsync,
  saveCaConfigAsync,
  getIstTodayIso,
  type CurrentAffairsCard,
  type CurrentAffairsConfig,
} from "@/lib/current-affairs-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const [config, cards] = await Promise.all([getCaConfigAsync(), getCaCardsAsync()]);
  const sorted = [...cards].sort((a, b) => {
    if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
      return Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
    }
    return String(b.date || "").localeCompare(String(a.date || ""));
  });

  return NextResponse.json(
    { success: true, config, cards: sorted },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

// Create or update a Current Affairs card
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const titleEn = String(body?.title_en || "").trim();
    if (!titleEn) {
      return NextResponse.json({ error: "English headline is required." }, { status: 400 });
    }

    const cards = await getCaCardsAsync();
    const nowIso = new Date().toISOString();
    const id = body?.id ? String(body.id) : `ca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const existingIdx = cards.findIndex((c) => c.id === id);

    const bulletsEn = Array.isArray(body?.bullets_en)
      ? body.bullets_en.map((x: any) => String(x || "").trim()).filter(Boolean)
      : String(body?.bullets_en || "")
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean);

    const bulletsHi = Array.isArray(body?.bullets_hi)
      ? body.bullets_hi.map((x: any) => String(x || "").trim()).filter(Boolean)
      : String(body?.bullets_hi || "")
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean);

    const cleanMcq =
      body?.mcq && body.mcq.q_en && Array.isArray(body.mcq.options) && body.mcq.options.length === 4
        ? {
            q_en: String(body.mcq.q_en).trim(),
            q_hi: body.mcq.q_hi ? String(body.mcq.q_hi).trim() : undefined,
            options: body.mcq.options.map((o: any) => String(o || "").trim()) as [
              string,
              string,
              string,
              string,
            ],
            ans: Math.min(3, Math.max(0, Number(body.mcq.ans) || 0)) as 0 | 1 | 2 | 3,
            note: body.mcq.note ? String(body.mcq.note).trim() : undefined,
          }
        : null;

    const card: CurrentAffairsCard = {
      id,
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(body?.date || ""))
        ? String(body.date)
        : getIstTodayIso(),
      category: body?.category || "national_gk",
      title_en: titleEn,
      title_hi: body?.title_hi ? String(body.title_hi).trim() : undefined,
      bullets_en: bulletsEn.length > 0 ? bulletsEn : [titleEn],
      bullets_hi: bulletsHi.length > 0 ? bulletsHi : undefined,
      static_gk_en: body?.static_gk_en ? String(body.static_gk_en).trim() : undefined,
      static_gk_hi: body?.static_gk_hi ? String(body.static_gk_hi).trim() : undefined,
      source_name: String(body?.source_name || "SSCZone Editorial").trim(),
      source_url: body?.source_url ? String(body.source_url).trim() : undefined,
      image_url:
        body?.image_url && /^https?:\/\//i.test(String(body.image_url).trim())
          ? String(body.image_url).trim()
          : undefined,
      summary_en: body?.summary_en ? String(body.summary_en).trim() : undefined,
      summary_hi: body?.summary_hi ? String(body.summary_hi).trim() : undefined,
      ssc_score: Math.min(100, Math.max(0, Number(body?.ssc_score ?? 90))),
      status:
        body?.status === "draft" || body?.status === "skipped" ? body.status : "approved",
      is_pinned: Boolean(body?.is_pinned),
      is_high_impact: Boolean(body?.is_high_impact),
      mcq: cleanMcq,
      dedup_hash: crypto
        .createHash("sha256")
        .update(titleEn.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80))
        .digest("hex")
        .slice(0, 16),
      created_at: existingIdx >= 0 ? cards[existingIdx].created_at : nowIso,
      updated_at: nowIso,
    };

    if (existingIdx >= 0) cards[existingIdx] = card;
    else cards.unshift(card);

    await saveCaCardsAsync(cards);
    revalidatePath("/current-affairs");
    return NextResponse.json({ success: true, card });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to save card" }, { status: 500 });
  }
}

// Save remote Current Affairs UI & Ad Config
export async function PUT(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<CurrentAffairsConfig>;
    const current = await getCaConfigAsync();
    const next: CurrentAffairsConfig = {
      ...current,
      enabled: typeof body.enabled === "boolean" ? body.enabled : current.enabled,
      renderMode: body.renderMode === "webview" ? "webview" : "native",
      headerTitle: String(body.headerTitle || current.headerTitle).trim() || "Current Affairs",
      showCalendar: typeof body.showCalendar === "boolean" ? body.showCalendar : current.showCalendar,
      showBullets: typeof body.showBullets === "boolean" ? body.showBullets : current.showBullets,
      showHeroArt: typeof body.showHeroArt === "boolean" ? body.showHeroArt : current.showHeroArt,
      showStaticGk: typeof body.showStaticGk === "boolean" ? body.showStaticGk : current.showStaticGk,
      showMcq: typeof body.showMcq === "boolean" ? body.showMcq : current.showMcq,
      showNewsTab: typeof body.showNewsTab === "boolean" ? body.showNewsTab : current.showNewsTab,
      dailyQuota: Math.min(30, Math.max(1, Number(body.dailyQuota ?? current.dailyQuota))),
      adEnabled: typeof body.adEnabled === "boolean" ? body.adEnabled : current.adEnabled,
      adEvery: Math.min(20, Math.max(3, Number(body.adEvery ?? current.adEvery))),
      autoApproveOfficialScore: Math.min(
        100,
        Math.max(0, Number(body.autoApproveOfficialScore ?? current.autoApproveOfficialScore))
      ),
      categories:
        Array.isArray(body.categories) && body.categories.length > 0
          ? body.categories
          : current.categories,
      newsSources:
        Array.isArray(body.newsSources)
          ? body.newsSources
              .filter((x: any) => x && String(x.name || "").trim() && String(x.url || "").trim())
              .map((x: any, i: number) => ({
                id: String(x.id || `ns_${Date.now()}_${i}`),
                name: String(x.name).trim(),
                shortCode: String(x.shortCode || String(x.name).slice(0, 2)).trim().toUpperCase().slice(0, 3),
                subtitle: String(x.subtitle || "").trim(),
                url: /^https?:\/\//i.test(String(x.url).trim())
                  ? String(x.url).trim()
                  : `https://${String(x.url).trim()}`,
                group:
                  x.group === "official" || x.group === "editorial" || x.group === "economy"
                    ? x.group
                    : "national",
                color:
                  x.color === "indigo" ||
                  x.color === "sky" ||
                  x.color === "teal" ||
                  x.color === "amber" ||
                  x.color === "emerald" ||
                  x.color === "rose"
                    ? x.color
                    : "violet",
                active: x.active !== false,
              }))
          : current.newsSources,
    };

    await saveCaConfigAsync(next);
    revalidatePath("/current-affairs");
    return NextResponse.json({ success: true, config: next });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to save config" }, { status: 500 });
  }
}

// Quick status / pin / high-impact toggle
export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const id = String(body?.id || "");
    if (!id) return NextResponse.json({ error: "Missing card id" }, { status: 400 });

    const cards = await getCaCardsAsync();
    const idx = cards.findIndex((c) => c.id === id);
    if (idx === -1) return NextResponse.json({ error: "Card not found" }, { status: 404 });

    const cur = cards[idx];
    cards[idx] = {
      ...cur,
      status:
        body.status === "approved" || body.status === "draft" || body.status === "skipped"
          ? body.status
          : cur.status,
      is_pinned: typeof body.is_pinned === "boolean" ? body.is_pinned : cur.is_pinned,
      is_high_impact:
        typeof body.is_high_impact === "boolean" ? body.is_high_impact : cur.is_high_impact,
      updated_at: new Date().toISOString(),
    };

    await saveCaCardsAsync(cards);
    revalidatePath("/current-affairs");
    return NextResponse.json({ success: true, card: cards[idx] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update card" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Missing card id" }, { status: 400 });

  const cards = await getCaCardsAsync();
  const next = cards.filter((c) => c.id !== id);
  await saveCaCardsAsync(next);
  revalidatePath("/current-affairs");
  return NextResponse.json({ success: true, remaining: next.length });
}
