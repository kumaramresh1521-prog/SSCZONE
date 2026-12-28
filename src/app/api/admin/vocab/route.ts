import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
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

  const scope = req.nextUrl.searchParams.get("scope") || "";
  if (scope === "bank_topics") {
    const subjectId = Number(req.nextUrl.searchParams.get("subjectId") || 2) || 2;
    const { data: topics, error } = await supabaseAdmin
      .from("topics")
      .select("id,title,subject_id")
      .eq("subject_id", subjectId)
      .order("id", { ascending: true });
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json(
      { success: true, topics: topics || [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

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

    // Pull fresh MCQs from Supabase Question Bank topics into vocab_daily_quiz
    if (body?.action === "pull_from_bank") {
      const topicIds: number[] = Array.isArray(body?.topicIds)
        ? body.topicIds
            .map((id: unknown) => Number(id))
            .filter((id: number) => Number.isInteger(id) && id > 0)
            .slice(0, 6)
        : [];
      if (topicIds.length === 0) {
        return NextResponse.json(
          { success: false, error: "Select at least 1 Question Bank topic" },
          { status: 400 }
        );
      }
      const perTopic = Math.max(1, Math.min(20, Number(body?.perTopic) || 5));
      const replaceExisting = body?.replaceExisting !== false;
      const randomPick = body?.randomPick !== false;

      const { data: topicRows } = await supabaseAdmin
        .from("topics")
        .select("id,title")
        .in("id", topicIds);
      const topicTitleMap = new Map<number, string>();
      (topicRows || []).forEach((t: { id: number; title: string }) => {
        topicTitleMap.set(t.id, String(t.title || "").trim());
      });

      const existing = replaceExisting ? [] : await getVocabDailyQuizAsync();
      const seenQuestions = new Set(existing.map((q) => q.question.trim().toLowerCase()));
      const seenSourceIds = new Set(
        existing.map((q) => q.source_id).filter((n): n is number => typeof n === "number")
      );
      const ansMap: Record<string, 0 | 1 | 2 | 3> = { A: 0, B: 1, C: 2, D: 3 };
      const nowIso = new Date().toISOString();
      const pulled: VocabDailyQuizItem[] = [];
      let skipped = 0;

      for (const tid of topicIds) {
        const { data: rows, error: qErr } = await supabaseAdmin
          .from("questions")
          .select(
            "id,topic_id,question_text,option_a,option_b,option_c,option_d,correct_answer,explanation,exam_tag,image_url"
          )
          .eq("topic_id", tid)
          .eq("is_active", true)
          .is("image_url", null)
          .limit(60);
        if (qErr || !Array.isArray(rows)) continue;

        const cleanRows = rows.filter((r: any) => {
          const qt = String(r?.question_text || "").trim();
          const ans = String(r?.correct_answer || "").trim().toUpperCase();
          return (
            qt &&
            r?.option_a &&
            r?.option_b &&
            r?.option_c &&
            r?.option_d &&
            ans in ansMap &&
            !seenSourceIds.has(Number(r.id)) &&
            !seenQuestions.has(qt.toLowerCase())
          );
        });

        // Prefer non-"underlined" questions when enough exist so mobile text has zero missing underline ambiguity
        const preferred = cleanRows.filter(
          (r: any) => !/\bunderlined\b/i.test(String(r?.question_text || ""))
        );
        const pool = preferred.length >= perTopic ? preferred : cleanRows;

        if (randomPick) {
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
          }
        }

        const picked = pool.slice(0, perTopic);
        const topicName = topicTitleMap.get(tid) || `Topic ${tid}`;
        for (const r of picked) {
          const qt = String(r.question_text).trim();
          const ans = String(r.correct_answer).trim().toUpperCase();
          seenQuestions.add(qt.toLowerCase());
          seenSourceIds.add(Number(r.id));
          pulled.push({
            id: `vdq_qb_${r.id}`,
            date: todayIst,
            question: qt,
            options: [
              String(r.option_a).trim(),
              String(r.option_b).trim(),
              String(r.option_c).trim(),
              String(r.option_d).trim(),
            ],
            answerIndex: ansMap[ans],
            explanation: r.explanation ? String(r.explanation).trim() : undefined,
            topic: topicName,
            exam_tag: r.exam_tag ? String(r.exam_tag).trim() : undefined,
            source_id: Number(r.id),
            active: true,
            updated_at: nowIso,
          });
        }
        if (picked.length < perTopic) {
          skipped += perTopic - picked.length;
        }
      }

      if (pulled.length === 0) {
        return NextResponse.json(
          { success: false, error: "No clean MCQ questions found in selected topics" },
          { status: 400 }
        );
      }

      const nextList = replaceExisting ? pulled : [...pulled, ...existing];
      await saveVocabDailyQuizAsync(nextList);
      return NextResponse.json({
        success: true,
        added: pulled.length,
        skipped,
        dailyQuizItems: nextList,
      });
    }

    // Save Daily Quiz section header config directly from Daily Quiz tab
    if (body?.action === "save_daily_quiz_section") {
      const current = await getVocabConfigAsync();
      const s = body?.dailyQuizSection || {};
      const next: VocabConfig = {
        ...current,
        dailyQuizSection: {
          ...DEFAULT_DAILY_QUIZ_SECTION,
          ...current.dailyQuizSection,
          enabled:
            typeof s.enabled === "boolean"
              ? s.enabled
              : current.dailyQuizSection?.enabled ?? true,
          title: String(s.title || current.dailyQuizSection?.title || "Daily Quiz")
            .trim()
            .slice(0, 60),
          subtitle: String(s.subtitle ?? current.dailyQuizSection?.subtitle ?? "")
            .trim()
            .slice(0, 120),
          ctaLabel: String(s.ctaLabel || current.dailyQuizSection?.ctaLabel || "Start Quiz")
            .trim()
            .slice(0, 32),
        },
        updatedAt: new Date().toISOString(),
      };
      await saveVocabConfigAsync(next);
      return NextResponse.json({ success: true, config: next });
    }

    // Update or toggle an individual Daily Quiz question
    if (body?.action === "update_daily_quiz_item" || body?.action === "toggle_daily_quiz_item") {
      const id = String(body?.id || "").trim();
      if (!id) {
        return NextResponse.json({ success: false, error: "Missing question id" }, { status: 400 });
      }
      const list = await getVocabDailyQuizAsync();
      const idx = list.findIndex((x) => x.id === id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: "Question not found" }, { status: 404 });
      }
      const prev = list[idx];
      if (body.action === "toggle_daily_quiz_item") {
        list[idx] = {
          ...prev,
          active: typeof body.active === "boolean" ? body.active : prev.active === false,
          updated_at: new Date().toISOString(),
        };
      } else {
        const opts = Array.isArray(body.options)
          ? body.options.map((x: unknown) => String(x || "").trim())
          : prev.options;
        const ansIdx =
          typeof body.answerIndex === "number" && body.answerIndex >= 0 && body.answerIndex <= 3
            ? (body.answerIndex as 0 | 1 | 2 | 3)
            : prev.answerIndex;
        list[idx] = {
          ...prev,
          question: body.question ? String(body.question).trim() : prev.question,
          options:
            opts.length >= 4 && opts.slice(0, 4).every(Boolean)
              ? [opts[0], opts[1], opts[2], opts[3]]
              : prev.options,
          answerIndex: ansIdx,
          explanation:
            body.explanation !== undefined
              ? String(body.explanation || "").trim() || undefined
              : prev.explanation,
          topic:
            body.topic !== undefined ? String(body.topic || "").trim() || undefined : prev.topic,
          active: typeof body.active === "boolean" ? body.active : prev.active,
          updated_at: new Date().toISOString(),
        };
      }
      await saveVocabDailyQuizAsync(list);
      return NextResponse.json({ success: true, dailyQuizItems: list });
    }

    // Clear all Daily Quiz questions
    if (body?.action === "clear_daily_quiz") {
      await saveVocabDailyQuizAsync([]);
      return NextResponse.json({ success: true, dailyQuizItems: [] });
    }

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
