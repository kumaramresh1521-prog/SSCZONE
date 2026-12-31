import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createClient } from "@/lib/supabase-server";
import {
  REPORT_RESOLUTIONS_KEY,
  notifyUserById,
  type ReportResolutionMeta,
} from "@/lib/push-notify-helpers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseQuestionSourceFromRaw(rawId?: string | null): "paper_questions" | "questions" | null {
  if (!rawId) return null;
  const lower = String(rawId).trim().toLowerCase();
  if (lower.startsWith("pyq:") || lower.startsWith("pyq_")) return "paper_questions";
  if (lower.startsWith("bank:") || lower.startsWith("bank_")) return "questions";
  return null;
}

function buildRawQuestionTag(params: {
  questionId: string | number | undefined;
  numericQuestionId: number;
  source?: string | null;
  paperId?: number | string | null;
  questionNumber?: number | string | null;
}): string {
  const src = String(params.source || "").toLowerCase().trim();
  const rawStr = String(params.questionId ?? params.numericQuestionId).trim();
  if (src === "pyq" || params.paperId || rawStr.toLowerCase().startsWith("pyq")) {
    const pPart = params.paperId ? `:p${params.paperId}` : "";
    const qPart = params.questionNumber ? `:q${params.questionNumber}` : "";
    return `pyq:${params.numericQuestionId}${pPart}${qPart}`;
  }
  if (src === "bank" || src === "question_bank" || rawStr.toLowerCase().startsWith("bank")) {
    return `bank:${params.numericQuestionId}`;
  }
  if (src === "daily" || src === "daily_quiz" || rawStr.toLowerCase().startsWith("q_") || rawStr.toLowerCase().startsWith("r_")) {
    return `daily:${rawStr}`;
  }
  return rawStr;
}

// Helper to check admin for GET, PATCH, and DELETE
async function isUserAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV === "development") return true;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
    return !!data?.is_admin;
  } catch {
    return false;
  }
}

async function resolveRequestUserId(request: Request): Promise<string | null> {
  try {
    const authHeader = request.headers.get("authorization") || "";
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const { data } = await supabaseAdmin.auth.getUser(token);
        if (data?.user?.id) return data.user.id;
      }
    }
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

// POST /api/reports - Students reporting question issues or site health anomalies
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const resolvedUserId = await resolveRequestUserId(request);

    const {
      questionId,
      reason,
      description,
      questionText,
      source,
      paperId,
      questionNumber,
      rawQuestionId,
      type = "question_issue",
      meta = {},
    } = body;

    const effectiveSource =
      source ||
      meta?.questionSource ||
      (meta?.source && meta.source !== "android_app" ? meta.source : undefined) ||
      null;
    const effectivePaperId = paperId ?? meta?.paperId ?? null;
    const effectiveQuestionNumber = questionNumber ?? meta?.questionNumber ?? null;

    // Safely extract numeric ID even if questionId is "pyq_15309", "bank_7422", or "q_1"
    const parsedDigits = parseInt(String(questionId || "").replace(/\D/g, ""), 10);
    const numericQuestionId = Number.isSafeInteger(Number(questionId))
      ? Number(questionId)
      : Number.isSafeInteger(parsedDigits) && parsedDigits > 0
      ? parsedDigits
      : 1;

    if (type === "question_issue" && !questionId) {
      return NextResponse.json({ error: "questionId is required" }, { status: 400 });
    }
    if (typeof description === "string" && description.length > 2000) {
      return NextResponse.json({ error: "Description is too long" }, { status: 400 });
    }

    const hasExplicitPrefix =
      typeof rawQuestionId === "string" && /^(pyq|bank|daily)[:_]/i.test(rawQuestionId.trim());
    const rawTag = hasExplicitPrefix
      ? rawQuestionId.trim().slice(0, 120)
      : buildRawQuestionTag({
          questionId,
          numericQuestionId,
          source: effectiveSource,
          paperId: effectivePaperId,
          questionNumber: effectiveQuestionNumber,
        }).slice(0, 120);

    const reportPayload = {
      id: Date.now(),
      type,
      question_id: numericQuestionId,
      raw_question_id: rawTag,
      question_text: typeof questionText === "string" ? questionText.slice(0, 4000) : null,
      reason: typeof reason === "string" ? reason.slice(0, 120) : "Flagged issue",
      description: typeof description === "string" ? description : null,
      user_id: resolvedUserId,
      status: "pending",
      created_at: new Date().toISOString(),
      meta: {
        ...(meta && typeof meta === "object" ? meta : {}),
        questionSource: effectiveSource,
        paperId: effectivePaperId,
        questionNumber: effectiveQuestionNumber,
      },
    };

    // 1. Try dedicated question_reports table (uses raw_question_id without invalid FK assumptions)
    let inserted = false;
    try {
      const { error: qrError } = await supabaseAdmin
        .from("question_reports")
        .insert({
          question_id: numericQuestionId,
          raw_question_id: rawTag,
          user_id: resolvedUserId,
          reason: typeof reason === "string" ? reason.slice(0, 120) : "other",
          description: typeof description === "string" ? description : null,
          status: "pending",
        });

      if (!qrError) {
        inserted = true;
      } else {
        console.warn("[POST /api/reports] question_reports insert failed, trying fallback:", qrError.message);
      }
    } catch (e) {
      console.warn("[POST /api/reports] question_reports exception:", e);
    }

    // 2. Persistent Supabase fallback using system-records in blogs table
    if (!inserted) {
      const slug = `sys-report-${type}-${questionId || Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const title = type === "question_issue"
        ? `[Student Flag] Question #${questionId}: ${reason}`
        : `[System Error] ${reason}`;

      const { error: blogErr } = await supabaseAdmin
        .from("blogs")
        .insert([
          {
            title,
            slug,
            excerpt: description ? description.substring(0, 160) : `Reported issue on Question #${questionId}`,
            content: JSON.stringify(reportPayload),
            keywords: `system-report:${type}`,
            seo_title: `Report-${questionId}`.slice(0, 60),
            is_published: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]);

      if (blogErr) {
        console.error("[POST /api/reports] Fallback report insert failed:", blogErr);
        return NextResponse.json(
          { success: false, error: "Could not save report to database." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Report logged successfully. Our academic team is reviewing it.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to process report" }, { status: 500 });
  }
}

function formatPaperQuestion(pq: any) {
  return {
    id: pq.id,
    question_text: pq.question_text,
    option_a: pq.option_a,
    option_b: pq.option_b,
    option_c: pq.option_c,
    option_d: pq.option_d,
    correct_answer: pq.correct_answer,
    explanation: pq.explanation,
    paper_id: pq.paper_id,
    paper_title: pq.paper?.title,
    question_number: pq.question_number,
  };
}

function formatBankQuestion(q: any) {
  return {
    id: q.id,
    question_text: q.question_text,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
    correct_answer: q.correct_answer,
    explanation: q.explanation,
    topic_id: q.topic_id,
  };
}

// GET /api/reports - Admin retrieving all student reports & site alerts
export async function GET(request: Request) {
  const admin = await isUserAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status");

  try {
    const reportsList: any[] = [];

    // 1. Fetch question_reports WITHOUT PostgREST embedded FK join (which fails when no FK exists)
    const { data: qrData, error: qrErr } = await supabaseAdmin
      .from("question_reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (qrErr) {
      console.error("[GET /api/reports] question_reports query error:", qrErr.message);
    } else if (qrData && qrData.length > 0) {
      const uniqueQrIds = Array.from(
        new Set(
          qrData
            .map((r: any) => Number(r.question_id))
            .filter((n: number) => Number.isSafeInteger(n) && n > 0)
        )
      );

      let qrPqMap = new Map<number, any>();
      let qrBankMap = new Map<number, any>();
      if (uniqueQrIds.length > 0) {
        const [pqRes, bankRes] = await Promise.all([
          supabaseAdmin
            .from("paper_questions")
            .select("id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, paper_id, question_number, paper:previous_papers(title)")
            .in("id", uniqueQrIds),
          supabaseAdmin
            .from("questions")
            .select("id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, topic_id")
            .in("id", uniqueQrIds),
        ]);
        if (pqRes.data) qrPqMap = new Map(pqRes.data.map((p: any) => [p.id, p]));
        if (bankRes.data) qrBankMap = new Map(bankRes.data.map((q: any) => [q.id, q]));
      }

      for (const r of qrData) {
        const qId = Number(r.question_id);
        const pq = qrPqMap.get(qId);
        const bankQ = qrBankMap.get(qId);
        const hintedSource = parseQuestionSourceFromRaw(r.raw_question_id);

        let chosenSource: "paper_questions" | "questions" | undefined;
        let resolvedQ: any = undefined;
        if (hintedSource === "paper_questions" && pq) {
          chosenSource = "paper_questions";
          resolvedQ = formatPaperQuestion(pq);
        } else if (hintedSource === "questions" && bankQ) {
          chosenSource = "questions";
          resolvedQ = formatBankQuestion(bankQ);
        } else if (pq && !bankQ) {
          chosenSource = "paper_questions";
          resolvedQ = formatPaperQuestion(pq);
        } else if (bankQ && !pq) {
          chosenSource = "questions";
          resolvedQ = formatBankQuestion(bankQ);
        } else if (pq && bankQ) {
          // Both tables contain this numeric ID (legacy report without source tag).
          // Prefer paper_questions for app/PYQ-range IDs while exposing alternate_question for admin inspection.
          chosenSource = "paper_questions";
          resolvedQ = formatPaperQuestion(pq);
        }

        reportsList.push({
          ...r,
          record_source: "question_reports",
          question_source: chosenSource,
          has_id_collision: Boolean(pq && bankQ && !hintedSource),
          alternate_question:
            pq && bankQ && !hintedSource
              ? {
                  question_source: "questions" as const,
                  question: formatBankQuestion(bankQ),
                }
              : undefined,
          question: resolvedQ,
        });
      }
    }

    // 2. Fetch system reports stored in Supabase blogs fallback
    try {
      const { data: sysData, error: sysErr } = await supabaseAdmin
        .from("blogs")
        .select("*")
        .ilike("keywords", "%system-report%")
        .order("created_at", { ascending: false });

      if (!sysErr && sysData) {
        const sysParsedList: any[] = [];
        const sysQIdsToLookup: number[] = [];

        for (const item of sysData) {
          try {
            const parsed = JSON.parse(item.content);
            const qId = parsed.question_id ? Number(parsed.question_id) : null;
            if (qId && Number.isSafeInteger(qId) && qId > 0 && qId <= 2147483647) {
              sysQIdsToLookup.push(qId);
            }
            sysParsedList.push({ item, parsed, qId });
          } catch {
            reportsList.push({
              id: item.id,
              record_source: "blogs_sys",
              question_id: null,
              reason: item.title,
              description: item.excerpt,
              status: "pending",
              created_at: item.created_at,
            });
          }
        }

        let sysPqMap = new Map<number, any>();
        let sysQMap = new Map<number, any>();
        if (sysQIdsToLookup.length > 0) {
          const uniqueIds = Array.from(new Set(sysQIdsToLookup));
          const [pqRes, qRes] = await Promise.all([
            supabaseAdmin
              .from("paper_questions")
              .select("id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, paper_id, question_number, paper:previous_papers(title)")
              .in("id", uniqueIds),
            supabaseAdmin
              .from("questions")
              .select("id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, topic_id")
              .in("id", uniqueIds),
          ]);
          if (pqRes.data) sysPqMap = new Map(pqRes.data.map((p: any) => [p.id, p]));
          if (qRes.data) sysQMap = new Map(qRes.data.map((q: any) => [q.id, q]));
        }

        for (const { item, parsed, qId } of sysParsedList) {
          const pq = qId ? sysPqMap.get(qId) : null;
          const q = qId ? sysQMap.get(qId) : null;
          const hinted = parseQuestionSourceFromRaw(parsed.raw_question_id) ||
            (parsed.meta?.questionSource === "pyq" || parsed.meta?.paperId ? "paper_questions" : parsed.meta?.questionSource === "bank" ? "questions" : null);

          let chosenSource: "paper_questions" | "questions" | undefined;
          let resolvedQ: any;
          if (hinted === "paper_questions" && pq) {
            chosenSource = "paper_questions";
            resolvedQ = formatPaperQuestion(pq);
          } else if (hinted === "questions" && q) {
            chosenSource = "questions";
            resolvedQ = formatBankQuestion(q);
          } else if (pq) {
            chosenSource = "paper_questions";
            resolvedQ = formatPaperQuestion(pq);
          } else if (q) {
            chosenSource = "questions";
            resolvedQ = formatBankQuestion(q);
          } else {
            resolvedQ = {
              question_text: parsed.question_text || item.title,
              correct_answer: parsed.meta?.correct_answer || "N/A",
            };
          }

          reportsList.push({
            id: item.id,
            record_source: "blogs_sys",
            question_id: qId,
            raw_question_id: parsed.raw_question_id || null,
            question_source: chosenSource,
            user_id: parsed.user_id,
            reason: parsed.reason,
            description: parsed.description,
            status: parsed.status || "pending",
            created_at: item.created_at || parsed.created_at,
            question: resolvedQ,
          });
        }
      }
    } catch {}

    // Sort descending by created_at
    reportsList.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const filtered = statusFilter && statusFilter !== "all"
      ? reportsList.filter((r) => r.status === statusFilter)
      : reportsList;

    return NextResponse.json(
      {
        reports: filtered,
        totalCount: reportsList.length,
        pendingCount: reportsList.filter((r) => r.status === "pending").length,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load reports" }, { status: 500 });
  }
}

// PATCH /api/reports - Admin resolving or updating status of a report (+ optional user notification)
export async function PATCH(request: Request) {
  if (!(await isUserAdmin())) {
    return NextResponse.json({ error: "Unauthorized: Admin privileges required" }, { status: 403 });
  }

  try {
    const { id, status, record_source, admin_note } = await request.json();
    if (!id || !status) {
      return NextResponse.json({ error: "id and status are required" }, { status: 400 });
    }

    const cleanNote = typeof admin_note === "string" ? admin_note.trim().slice(0, 400) : "";
    let reportUserId: string | null = null;
    let reportQuestionId: number | string | null = null;

    if (record_source === "blogs_sys" || (typeof id === "string" && id.includes("-"))) {
      const { data: blogRow, error: fetchErr } = await supabaseAdmin.from("blogs").select("content").eq("id", id).single();
      if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
      if (blogRow?.content) {
        try {
          const parsed = JSON.parse(blogRow.content);
          reportUserId = parsed.user_id || null;
          reportQuestionId = parsed.question_id || null;
          parsed.status = status;
          if (cleanNote) parsed.admin_note = cleanNote;
          const { error: updErr } = await supabaseAdmin
            .from("blogs")
            .update({ content: JSON.stringify(parsed), updated_at: new Date().toISOString() })
            .eq("id", id);
          if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
        } catch {
          const { error: updErr } = await supabaseAdmin
            .from("blogs")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", id);
          if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
        }
      }
    } else {
      const { data: curRow } = await supabaseAdmin
        .from("question_reports")
        .select("user_id, question_id")
        .eq("id", id)
        .maybeSingle();
      reportUserId = curRow?.user_id || null;
      reportQuestionId = curRow?.question_id || null;

      const { error: updErr } = await supabaseAdmin
        .from("question_reports")
        .update({ status })
        .eq("id", id);
      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    let notifyResult = { hasUser: Boolean(reportUserId), appSent: 0, webSent: 0 };

    if (status === "resolved") {
      const nowIso = new Date().toISOString();
      if (reportUserId) {
        try {
          const msgBody = cleanNote
            ? `Question #${reportQuestionId || id}: ${cleanNote}`
            : `Thank you for reporting! Question #${reportQuestionId || id} has been reviewed and fixed on SSCZone.`;
          const sent = await notifyUserById(reportUserId, {
            title: "Your Reported Question Is Fixed",
            body: msgBody,
            url: "/dashboard",
            tag: `report_fixed_${id}`,
          });
          notifyResult = { hasUser: true, ...sent };
        } catch {}
      }

      try {
        const { data: existingMeta } = await supabaseAdmin
          .from("site_settings")
          .select("value")
          .eq("key", REPORT_RESOLUTIONS_KEY)
          .maybeSingle();
        const prevMap: Record<string, ReportResolutionMeta> =
          existingMeta?.value && typeof existingMeta.value === "object"
            ? { ...(existingMeta.value as Record<string, ReportResolutionMeta>) }
            : {};
        prevMap[String(id)] = {
          reportId: String(id),
          adminNote: cleanNote,
          resolvedAt: nowIso,
          userId: reportUserId,
          appSent: notifyResult.appSent,
          webSent: notifyResult.webSent,
        };
        const entries = Object.entries(prevMap).slice(-500);
        await supabaseAdmin.from("site_settings").upsert(
          {
            key: REPORT_RESOLUTIONS_KEY,
            value: Object.fromEntries(entries),
            updated_at: nowIso,
          },
          { onConflict: "key" }
        );
      } catch {}
    }

    return NextResponse.json({
      success: true,
      message: `Report marked as ${status}`,
      notifyResult,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update report" }, { status: 500 });
  }
}

// DELETE /api/reports - Admin deleting a report entry cleanly via service role
export async function DELETE(request: Request) {
  if (!(await isUserAdmin())) {
    return NextResponse.json({ error: "Unauthorized: Admin privileges required" }, { status: 403 });
  }

  try {
    const { id, record_source } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    if (record_source === "blogs_sys" || (typeof id === "string" && id.includes("-"))) {
      const { error } = await supabaseAdmin.from("blogs").delete().eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else {
      const { error } = await supabaseAdmin.from("question_reports").delete().eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete report" }, { status: 500 });
  }
}
