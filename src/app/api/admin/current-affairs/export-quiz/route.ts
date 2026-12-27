import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { getCaCardsAsync, getIstTodayIso } from "@/lib/current-affairs-store";
import { upsertDailyQuizAsync, type DailyQuiz, type DailyQuizQuestion } from "@/lib/daily-quiz-store";

export const dynamic = "force-dynamic";

const LETTERS = ["A", "B", "C", "D"] as const;

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => ({}));
    const dateFilter = String(body?.date || "").trim();
    const cards = await getCaCardsAsync();

    let pool = cards.filter((c) => c.status === "approved" && c.mcq && c.mcq.options?.length === 4);
    if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      pool = pool.filter((c) => c.date === dateFilter);
    }

    if (pool.length === 0) {
      return NextResponse.json(
        { error: "No approved Current Affairs cards with MCQs found for export." },
        { status: 400 }
      );
    }

    const quizQuestions: DailyQuizQuestion[] = pool.slice(0, 50).map((c, idx) => ({
      id: `caq_${Date.now()}_${idx + 1}`,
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

    const quizDate = dateFilter || getIstTodayIso();
    const nowIso = new Date().toISOString();
    const quiz: DailyQuiz = {
      id: `dq_ca_${quizDate.replace(/-/g, "")}_${Math.random().toString(36).slice(2, 6)}`,
      title: String(
        body?.title || `Current Affairs Capsule Quiz (${quizDate})`
      ).trim(),
      date: quizDate,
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
    return NextResponse.json({
      success: true,
      quizId: quiz.id,
      exportedCount: quizQuestions.length,
      message: `Exported ${quizQuestions.length} Current Affairs MCQs directly into Daily Quiz!`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to export Current Affairs quiz" },
      { status: 500 }
    );
  }
}
