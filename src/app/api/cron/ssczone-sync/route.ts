import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCaCardsAsync,
  saveCaCardsAsync,
  getCaConfigAsync,
  getIstTodayIso,
} from "@/lib/current-affairs-store";
import { fetchOfficialCurrentAffairsDrafts } from "@/lib/current-affairs-fetcher";
import {
  upsertDailyQuizAsync,
  type DailyQuiz,
  type DailyQuizQuestion,
} from "@/lib/daily-quiz-store";

export const dynamic = "force-dynamic";

const LETTERS = ["A", "B", "C", "D"] as const;

function isAuthorizedCron(req: NextRequest): { ok: true } | { ok: false; status: number; error: string } {
  const secret = process.env.CRON_SECRET?.trim() || "";
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: "CRON_SECRET is not configured on the server.",
    };
  }
  const auth = req.headers.get("authorization") || "";
  const match = auth.match(/^Bearer\s+(.+)$/i);
  const provided = match ? match[1].trim() : "";
  if (!provided) {
    return { ok: false, status: 401, error: "Missing Authorization Bearer token." };
  }
  const a = Buffer.from(secret);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Invalid cron token." };
  }
  return { ok: true };
}

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST with Authorization Bearer CRON_SECRET." },
    { status: 405 }
  );
}

export async function POST(req: NextRequest) {
  const auth = isAuthorizedCron(req);
  if (!auth.ok) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
  }

  try {
    const todayIst = getIstTodayIso();
    const [config, existing] = await Promise.all([getCaConfigAsync(), getCaCardsAsync()]);

    const fetchResult = await fetchOfficialCurrentAffairsDrafts(
      existing,
      config.autoApproveOfficialScore > 0 ? config.autoApproveOfficialScore : 78,
      {
        crossVerify: true,
        strictAutoApprove: true,
        minOfficialScore: config.autoApproveOfficialScore > 0 ? Math.max(75, config.autoApproveOfficialScore) : 78,
        minCrossVerifiedScore: 75,
        maxNewPerRun: 6,
      }
    );

    const mergedCards = fetchResult.added.length > 0 ? [...fetchResult.added, ...existing] : existing;
    if (fetchResult.added.length > 0) {
      await saveCaCardsAsync(mergedCards);
    }

    // Update today's single Daily Quiz deterministically (zero duplicates across 3 daily runs!)
    // Strictly uses approved cards with verified 4-option MCQs only (zero fake/unverified MCQs).
    const todayVerifiedMcqCards = mergedCards.filter(
      (c) =>
        c.status === "approved" &&
        c.date === todayIst &&
        c.mcq &&
        Array.isArray(c.mcq.options) &&
        c.mcq.options.length === 4 &&
        Boolean(c.mcq.q_en?.trim())
    );

    let dailyQuizUpdated = false;
    let dailyQuizQuestionCount = 0;
    const quizId = `dq_ca_${todayIst.replace(/-/g, "")}`;

    if (todayVerifiedMcqCards.length > 0) {
      const seenQ = new Set<string>();
      const uniqueCards = todayVerifiedMcqCards.filter((c) => {
        const key = c.mcq!.q_en.trim().toLowerCase();
        if (seenQ.has(key)) return false;
        seenQ.add(key);
        return true;
      });

      const quizQuestions: DailyQuizQuestion[] = uniqueCards.slice(0, 30).map((c, idx) => ({
        id: `caq_${todayIst.replace(/-/g, "")}_${idx + 1}`,
        question_text: c.mcq!.q_en,
        question_text_hi: c.mcq!.q_hi || undefined,
        option_a: c.mcq!.options[0],
        option_b: c.mcq!.options[1],
        option_c: c.mcq!.options[2],
        option_d: c.mcq!.options[3],
        correct_answer: LETTERS[c.mcq!.ans] || "A",
        explanation: [c.mcq!.note, c.static_gk_en].filter(Boolean).join(" | ") || undefined,
        source: c.source_name,
        source_type: "bank",
        section_key: "ga",
        section_name: "Current Affairs & Static GK",
      }));

      const nowIso = new Date().toISOString();
      const quiz: DailyQuiz = {
        id: quizId,
        title: `Daily Current Affairs Quiz (${todayIst})`,
        date: todayIst,
        subject: "Current Affairs & GK",
        subject_key: "ga",
        target_exam: "SSC CGL / CHSL / MTS / CPO 2026",
        duration_minutes: Math.max(5, Math.round(quizQuestions.length * 0.6)),
        total_questions: quizQuestions.length,
        is_active: true,
        status: "approved",
        approved_at: nowIso,
        created_at: nowIso,
        updated_at: nowIso,
        questions: quizQuestions,
      };

      await upsertDailyQuizAsync(quiz);
      dailyQuizUpdated = true;
      dailyQuizQuestionCount = quizQuestions.length;
    }

    return NextResponse.json({
      success: true,
      dateIst: todayIst,
      aiKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      aiModel: fetchResult.aiModel,
      aiLastError: fetchResult.aiLastError,
      usedAiRewrite: fetchResult.usedAiRewrite,
      addedTotal: fetchResult.added.length,
      addedApproved: fetchResult.addedApproved,
      addedDraft: fetchResult.addedDraft,
      crossVerifiedCount: fetchResult.crossVerifiedCount,
      skippedLowScore: fetchResult.skippedLowScore,
      skippedDuplicate: fetchResult.skippedDuplicate,
      dailyQuizUpdated,
      dailyQuizId: dailyQuizUpdated ? quizId : null,
      dailyQuizQuestionCount,
      sourcesChecked: fetchResult.sourcesChecked,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Sync failed" },
      { status: 500 }
    );
  }
}
