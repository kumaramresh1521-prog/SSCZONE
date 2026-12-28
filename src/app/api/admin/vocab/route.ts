import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  getVocabConfigAsync,
  saveVocabConfigAsync,
  getVocabItemsAsync,
  saveVocabItemsAsync,
  getVocabDailyQuizAsync,
  saveVocabDailyQuizAsync,
  DEFAULT_EXPLORE_TABS,
  DEFAULT_FLASHCARD_CONFIG,
  DEFAULT_PRACTICE_SECTION,
  DEFAULT_DAILY_QUIZ_SECTION,
  DEFAULT_VOCAB_ROTATION,
  type VocabConfig,
  type VocabDailyQuizItem,
  type VocabExploreTab,
  type VocabItem,
  type VocabRotationMode,
  type VocabTabAction,
  type VocabTabIcon,
  type VocabType,
} from "@/lib/vocab-store";

const VALID_ACTIONS = new Set<VocabTabAction>([
  "word",
  "idiom",
  "ows",
  "syn_ant",
  "flashcards",
  "quiz",
  "custom",
]);
const VALID_ICONS = new Set<VocabTabIcon>([
  "book",
  "message",
  "sparkles",
  "repeat",
  "layers",
  "quiz",
  "star",
  "zap",
  "bookmark",
  "target",
]);

function sanitizeExploreTabs(raw: unknown, fallback: VocabExploreTab[]): VocabExploreTab[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback;
  return raw
    .slice(0, 6)
    .map((t: any, idx: number) => {
      const action: VocabTabAction = VALID_ACTIONS.has(t?.action) ? t.action : "word";
      const icon: VocabTabIcon = VALID_ICONS.has(t?.icon) ? t.icon : "book";
      const rawColor = String(t?.accentColor || "#4F46E5").trim();
      const accentColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "#4F46E5";
      return {
        id: String(t?.id || `tab_${idx}`).trim().slice(0, 48),
        title: String(t?.title || `Section ${idx + 1}`).trim().slice(0, 32),
        subtitle: String(t?.subtitle || "").trim().slice(0, 48),
        action,
        accentColor,
        icon,
        categoryKey: t?.categoryKey ? String(t.categoryKey).trim().slice(0, 40) : undefined,
        enabled: t?.enabled !== false,
        order: typeof t?.order === "number" ? t.order : idx,
      };
    })
    .sort((a, b) => a.order - b.order)
    .map((t, idx) => ({ ...t, order: idx }));
}

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const [config, items, dailyQuizItems] = await Promise.all([
    getVocabConfigAsync(),
    getVocabItemsAsync(),
    getVocabDailyQuizAsync(),
  ]);
  return NextResponse.json(
    { success: true, config, items, dailyQuizItems },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const toList = (val: unknown): string[] | undefined => {
      if (Array.isArray(val)) {
        const clean = val.map((x) => String(x || "").trim()).filter(Boolean);
        return clean.length > 0 ? clean : undefined;
      }
      if (typeof val === "string" && val.trim()) {
        const clean = val.split(",").map((x) => x.trim()).filter(Boolean);
        return clean.length > 0 ? clean : undefined;
      }
      return undefined;
    };
    const todayIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // Save Daily Quiz questions (single or bulk array) into vocab_daily_quiz
    if (body?.action === "save_daily_quiz") {
      const incoming = Array.isArray(body?.quizItems) ? body.quizItems : [body];
      const existing = await getVocabDailyQuizAsync();
      const seen = new Set(existing.map((q) => q.question.trim().toLowerCase()));
      const added: VocabDailyQuizItem[] = [];
      let skipped = 0;
      const nowIso = new Date().toISOString();
      const ansLetterToIdx = (v: unknown): 0 | 1 | 2 | 3 => {
        if (typeof v === "number" && v >= 0 && v <= 3) return v as 0 | 1 | 2 | 3;
        const s = String(v || "").trim().toUpperCase();
        if (s === "B" || s === "2") return 1;
        if (s === "C" || s === "3") return 2;
        if (s === "D" || s === "4") return 3;
        return 0;
      };
      for (let i = 0; i < incoming.length; i++) {
        const r = incoming[i];
        const qText = String(r?.question || "").trim();
        const opts = Array.isArray(r?.options)
          ? r.options.map((x: unknown) => String(x || "").trim())
          : [r?.optionA, r?.optionB, r?.optionC, r?.optionD].map((x) => String(x || "").trim());
        if (!qText || opts.length < 4 || opts.slice(0, 4).some((o: string) => !o)) {
          skipped++;
          continue;
        }
        const key = qText.toLowerCase();
        if (seen.has(key)) {
          skipped++;
          continue;
        }
        seen.add(key);
        added.push({
          id: `vdq_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(r?.date || "")) ? String(r.date) : todayIst,
          question: qText,
          options: [opts[0], opts[1], opts[2], opts[3]],
          answerIndex: ansLetterToIdx(r?.answerIndex ?? r?.answer),
          explanation: r?.explanation ? String(r.explanation).trim() : undefined,
          active: true,
          updated_at: nowIso,
        });
      }
      const nextList = [...added, ...existing];
      await saveVocabDailyQuizAsync(nextList);
      return NextResponse.json({
        success: true,
        added: added.length,
        skipped,
        dailyQuizItems: nextList,
      });
    }

    // Bulk import path (500-5000+ OWS / Idioms / Syn-Ant / Words in one save!)
    if (Array.isArray(body?.items)) {
      const existing = await getVocabItemsAsync();
      const seenKeys = new Set(
        existing.map((x) => `${x.type}::${x.term.trim().toLowerCase()}`)
      );
      const defaultType: VocabType =
        body?.defaultType === "word" || body?.defaultType === "ows" || body?.defaultType === "syn_ant"
          ? body.defaultType
          : "idiom";

      const toAdd: VocabItem[] = [];
      let skipped = 0;
      const nowIso = new Date().toISOString();

      for (let i = 0; i < body.items.length; i++) {
        const raw = body.items[i];
        const term = String(raw?.term || "").trim();
        const meaningEn = String(raw?.meaning_en || "").trim();
        if (!term || !meaningEn) {
          skipped++;
          continue;
        }
        const t: VocabType =
          raw?.type === "word" || raw?.type === "idiom" || raw?.type === "ows" || raw?.type === "syn_ant"
            ? raw.type
            : defaultType;
        const dedupeKey = `${t}::${term.toLowerCase()}`;
        if (seenKeys.has(dedupeKey)) {
          skipped++;
          continue;
        }
        seenKeys.add(dedupeKey);
        const rawImg = raw?.image_url ? String(raw.image_url).trim() : "";
        toAdd.push({
          id: `v_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(raw?.date || "")) ? String(raw.date) : todayIst,
          type: t,
          category: raw?.category ? String(raw.category).trim().slice(0, 40) : undefined,
          pos: raw?.pos ? String(raw.pos).trim() : t === "idiom" ? "Idiom" : t === "ows" ? "OWS" : undefined,
          term,
          pronunciation_hi: raw?.pronunciation_hi ? String(raw.pronunciation_hi).trim() : undefined,
          ipa: raw?.ipa ? String(raw.ipa).trim() : undefined,
          image_url: /^https?:\/\//i.test(rawImg) ? rawImg : undefined,
          meaning_en: meaningEn,
          meaning_hi: String(raw?.meaning_hi || "").trim(),
          synonyms: toList(raw?.synonyms),
          antonyms: toList(raw?.antonyms),
          trick: raw?.trick ? String(raw.trick).trim() : undefined,
          example: raw?.example ? String(raw.example).trim() : undefined,
          exam_tag: raw?.exam_tag ? String(raw.exam_tag).trim() : undefined,
          is_pinned: Boolean(raw?.is_pinned),
          active: raw?.active !== false,
          updated_at: nowIso,
        });
      }

      const nextList = [...toAdd, ...existing];
      await saveVocabItemsAsync(nextList);
      return NextResponse.json({
        success: true,
        added: toAdd.length,
        skipped,
        total: nextList.length,
      });
    }

    const term = String(body?.term || "").trim();
    const meaningEn = String(body?.meaning_en || "").trim();
    if (!term || !meaningEn) {
      return NextResponse.json(
        { error: "Term and English meaning are required." },
        { status: 400 }
      );
    }

    const type: VocabType =
      body?.type === "word" || body?.type === "ows" || body?.type === "syn_ant"
        ? body.type
        : "idiom";

    const items = await getVocabItemsAsync();
    const id = body?.id
      ? String(body.id)
      : `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const idx = items.findIndex((x) => x.id === id);

    const rawImg = body?.image_url ? String(body.image_url).trim() : "";
    const safeImg = /^https?:\/\//i.test(rawImg) ? rawImg : undefined;
    const entry: VocabItem = {
      id,
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(body?.date || ""))
        ? String(body.date)
        : todayIst,
      type,
      category: body?.category ? String(body.category).trim().slice(0, 40) : undefined,
      pos: body?.pos ? String(body.pos).trim() : undefined,
      term,
      pronunciation_hi: body?.pronunciation_hi ? String(body.pronunciation_hi).trim() : undefined,
      ipa: body?.ipa ? String(body.ipa).trim() : undefined,
      image_url: safeImg,
      meaning_en: meaningEn,
      meaning_hi: String(body?.meaning_hi || "").trim(),
      synonyms: toList(body?.synonyms),
      antonyms: toList(body?.antonyms),
      trick: body?.trick ? String(body.trick).trim() : undefined,
      extra: body?.extra ? String(body.extra).trim() : undefined,
      example: body?.example ? String(body.example).trim() : undefined,
      example_hi: body?.example_hi ? String(body.example_hi).trim() : undefined,
      exam_tag: body?.exam_tag ? String(body.exam_tag).trim() : undefined,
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
      subtitle: String(body.subtitle ?? current.subtitle).trim(),
      showHindi: typeof body.showHindi === "boolean" ? body.showHindi : current.showHindi,
      showExamples: typeof body.showExamples === "boolean" ? body.showExamples : current.showExamples,
      showDateStrip: typeof body.showDateStrip === "boolean" ? body.showDateStrip : false,
      showTricks: typeof body.showTricks === "boolean" ? body.showTricks : current.showTricks,
      showQuizButton: typeof body.showQuizButton === "boolean" ? body.showQuizButton : current.showQuizButton,
      adEnabled: typeof body.adEnabled === "boolean" ? body.adEnabled : current.adEnabled,
      adBannerEnabled:
        typeof body.adBannerEnabled === "boolean" ? body.adBannerEnabled : current.adBannerEnabled,
      adQuizResultEnabled:
        typeof body.adQuizResultEnabled === "boolean"
          ? body.adQuizResultEnabled
          : current.adQuizResultEnabled,
      adFlashcardEvery: Math.min(
        30,
        Math.max(0, Number(body.adFlashcardEvery ?? current.adFlashcardEvery ?? 0))
      ),
      adEvery: Math.min(20, Math.max(4, Number(body.adEvery ?? current.adEvery))),
      exploreTabs: sanitizeExploreTabs(body.exploreTabs, current.exploreTabs || DEFAULT_EXPLORE_TABS),
      flashcards: {
        ...DEFAULT_FLASHCARD_CONFIG,
        ...current.flashcards,
        ...(body.flashcards && typeof body.flashcards === "object"
          ? {
              enabled:
                typeof body.flashcards.enabled === "boolean"
                  ? body.flashcards.enabled
                  : current.flashcards.enabled,
              defaultDeck:
                body.flashcards.defaultDeck === "word" ||
                body.flashcards.defaultDeck === "idiom" ||
                body.flashcards.defaultDeck === "ows" ||
                body.flashcards.defaultDeck === "syn_ant" ||
                body.flashcards.defaultDeck === "saved"
                  ? body.flashcards.defaultDeck
                  : "all",
              showHindiHint:
                typeof body.flashcards.showHindiHint === "boolean"
                  ? body.flashcards.showHindiHint
                  : current.flashcards.showHindiHint,
              showImage:
                typeof body.flashcards.showImage === "boolean"
                  ? body.flashcards.showImage
                  : current.flashcards.showImage,
              showTrickOnBack:
                typeof body.flashcards.showTrickOnBack === "boolean"
                  ? body.flashcards.showTrickOnBack
                  : current.flashcards.showTrickOnBack,
              allowShuffle:
                typeof body.flashcards.allowShuffle === "boolean"
                  ? body.flashcards.allowShuffle
                  : current.flashcards.allowShuffle,
              cardLimit: Math.min(
                200,
                Math.max(0, Number(body.flashcards.cardLimit ?? current.flashcards.cardLimit ?? 0))
              ),
            }
          : {}),
      },
      practiceSection: {
        ...DEFAULT_PRACTICE_SECTION,
        ...current.practiceSection,
        ...(body.practiceSection && typeof body.practiceSection === "object"
          ? {
              enabled:
                typeof body.practiceSection.enabled === "boolean"
                  ? body.practiceSection.enabled
                  : current.practiceSection.enabled,
              title:
                String(body.practiceSection.title || current.practiceSection.title)
                  .trim()
                  .slice(0, 48) || "Practice Questions",
              subtitle: String(body.practiceSection.subtitle ?? current.practiceSection.subtitle)
                .trim()
                .slice(0, 90),
              subjectKey:
                String(body.practiceSection.subjectKey || "english")
                  .trim()
                  .toLowerCase()
                  .slice(0, 24) || "english",
              ctaLabel:
                String(body.practiceSection.ctaLabel || "Open Topic Bank")
                  .trim()
                  .slice(0, 28) || "Open Topic Bank",
            }
          : {}),
      },
      dailyQuizSection: {
        ...DEFAULT_DAILY_QUIZ_SECTION,
        ...current.dailyQuizSection,
        ...(body.dailyQuizSection && typeof body.dailyQuizSection === "object"
          ? {
              enabled:
                typeof body.dailyQuizSection.enabled === "boolean"
                  ? body.dailyQuizSection.enabled
                  : current.dailyQuizSection?.enabled ?? true,
              title:
                String(body.dailyQuizSection.title || current.dailyQuizSection?.title || "Daily Quiz")
                  .trim()
                  .slice(0, 48) || "Daily Quiz",
              subtitle: String(
                body.dailyQuizSection.subtitle ?? current.dailyQuizSection?.subtitle ?? ""
              )
                .trim()
                .slice(0, 96),
              ctaLabel:
                String(body.dailyQuizSection.ctaLabel || "Start Quiz")
                  .trim()
                  .slice(0, 28) || "Start Quiz",
            }
          : {}),
      },
      rotation: {
        mode: (body.rotation?.mode === "newest" || body.rotation?.mode === "full" || body.rotation?.mode === "daily_random"
          ? body.rotation.mode
          : current.rotation?.mode || DEFAULT_VOCAB_ROTATION.mode) as VocabRotationMode,
        dailyLimits: {
          word: Math.min(200, Math.max(0, Number(body.rotation?.dailyLimits?.word ?? current.rotation?.dailyLimits?.word ?? 10))),
          idiom: Math.min(200, Math.max(0, Number(body.rotation?.dailyLimits?.idiom ?? current.rotation?.dailyLimits?.idiom ?? 15))),
          ows: Math.min(200, Math.max(0, Number(body.rotation?.dailyLimits?.ows ?? current.rotation?.dailyLimits?.ows ?? 15))),
          syn_ant: Math.min(200, Math.max(0, Number(body.rotation?.dailyLimits?.syn_ant ?? current.rotation?.dailyLimits?.syn_ant ?? 15))),
        },
      },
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
  const scope = req.nextUrl.searchParams.get("scope") || "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  if (scope === "daily_quiz") {
    const qItems = await getVocabDailyQuizAsync();
    const next = qItems.filter((x) => x.id !== id);
    await saveVocabDailyQuizAsync(next);
    return NextResponse.json({ success: true, remaining: next.length });
  }

  const items = await getVocabItemsAsync();
  const next = items.filter((x) => x.id !== id);
  await saveVocabItemsAsync(next);
  return NextResponse.json({ success: true, remaining: next.length });
}
