import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getQuestionFingerprint } from "@/lib/question-dedup";
import { getQuestionBankPoolCount, pickRandomWindowOffset } from "@/lib/question-sampling";

export const dynamic = "force-dynamic";

function normalizeAnswer(ans: unknown): "A" | "B" | "C" | "D" {
  if (typeof ans !== "string" && typeof ans !== "number") return "A";
  const str = String(ans).trim().toUpperCase();
  if (str === "1" || str === "A") return "A";
  if (str === "2" || str === "B") return "B";
  if (str === "3" || str === "C") return "C";
  if (str === "4" || str === "D") return "D";
  return "A";
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const SECTION_CONFIG = [
  { key: "reasoning", name: "General Intelligence & Reasoning", min: 1, max: 25, qbSubjectIds: [3, 8, 12] },
  { key: "ga", name: "General Awareness (GK & Current Affairs)", min: 26, max: 50, qbSubjectIds: [4, 9, 13] },
  { key: "quant", name: "Quantitative Aptitude (Maths)", min: 51, max: 75, qbSubjectIds: [1, 6, 10] },
  { key: "english", name: "English Comprehension", min: 76, max: 100, qbSubjectIds: [2, 7, 11] },
];

function normalizeClozeForAllClients(raw: string): string {
  const txt = (raw || "").trim();
  const m = txt.match(
    /^Read the following passage and (?:select|choose) the most appropriate option to fill in blank No\.?\s*\(?(\d+)\)?\s*[:.]?\s*(?:Passage\s*:\s*)?([\s\S]+)$/i
  );
  if (!m) return txt;
  const blankNo = m[1];
  const passage = m[2].trim();
  if (!passage) return txt;
  return `Comprehension (Cloze Test — Blank ${blankNo}):\n${passage}\n---\nSelect the most appropriate option to fill in blank No. (${blankNo}).`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Metadata endpoint for Admin Panel dynamic Topic dropdown
    if (searchParams.get("meta") === "1") {
      const { data: topicsData } = await supabaseAdmin
        .from("topics")
        .select("id, title, subject_id")
        .order("title", { ascending: true });

      const topics = (topicsData || []).map((t: any) => {
        const sec = SECTION_CONFIG.find((s) => s.qbSubjectIds.includes(Number(t.subject_id)));
        return {
          id: Number(t.id),
          title: String(t.title || "").trim(),
          subject_id: Number(t.subject_id),
          subject_key: sec?.key || "mixed",
        };
      });

      return NextResponse.json({ success: true, topics });
    }

    // Targeted search endpoint for Admin Panel "Replace / Add Question from Bank" modal
    const searchKeyword = (searchParams.get("search") || "").trim();
    if (searchKeyword.length >= 2) {
      const subjectFilter = (searchParams.get("subject") || "all").toLowerCase();
      const topicIdStr = searchParams.get("topicId") || "";
      const filterTopicId = /^\d+$/.test(topicIdStr) ? Number(topicIdStr) : null;
      const limitNum = Math.min(25, Math.max(5, parseInt(searchParams.get("limit") || "15", 10) || 15));
      const matchedSec = SECTION_CONFIG.find((s) => s.key === subjectFilter);

      let bankQuery = supabaseAdmin
        .from("questions")
        .select(
          "id, question_text, question_text_hi, image_url, option_a, option_b, option_c, option_d, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, correct_answer, explanation, topics!inner(id, title, subject_id)"
        )
        .eq("is_active", true)
        .ilike("question_text", `%${searchKeyword}%`)
        .limit(limitNum);

      if (filterTopicId) {
        bankQuery = bankQuery.eq("topic_id", filterTopicId);
      } else if (matchedSec) {
        bankQuery = bankQuery.in("topics.subject_id", matchedSec.qbSubjectIds);
      }

      const [bankRes, pyqRes] = await Promise.all([
        bankQuery,
        filterTopicId
          ? Promise.resolve({ data: [] as any[] })
          : (() => {
              let pq = supabaseAdmin
                .from("paper_questions")
                .select(
                  "id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation"
                )
                .ilike("question_text", `%${searchKeyword}%`)
                .limit(Math.ceil(limitNum / 2));
              if (matchedSec) {
                pq = pq.gte("question_number", matchedSec.min).lte("question_number", matchedSec.max);
              }
              return pq;
            })(),
      ]);

      const results: any[] = [];
      const seenFp = new Set<string>();

      for (const q of bankRes.data || []) {
        const topicObj: any = Array.isArray(q.topics) ? q.topics[0] : q.topics;
        const sec = SECTION_CONFIG.find((s) => s.qbSubjectIds.includes(Number(topicObj?.subject_id)));
        const item = {
          id: `bank_${q.id}`,
          original_id: q.id,
          source_type: "bank",
          section_key: sec?.key || "mixed",
          section_name: sec?.name || topicObj?.title || "Question Bank",
          topic: topicObj?.title || "",
          question_text: normalizeClozeForAllClients(q.question_text || ""),
          question_text_hi: q.question_text_hi || null,
          image_url: q.image_url || null,
          option_a: (q.option_a || "").trim(),
          option_b: (q.option_b || "").trim(),
          option_c: (q.option_c || "").trim(),
          option_d: (q.option_d || "").trim(),
          option_a_image_url: q.option_a_image_url || null,
          option_b_image_url: q.option_b_image_url || null,
          option_c_image_url: q.option_c_image_url || null,
          option_d_image_url: q.option_d_image_url || null,
          correct_answer: normalizeAnswer(q.correct_answer),
          explanation: q.explanation || null,
        };
        if (
          !item.question_text ||
          !(item.option_a || item.option_a_image_url) ||
          !(item.option_b || item.option_b_image_url) ||
          !(item.option_c || item.option_c_image_url) ||
          !(item.option_d || item.option_d_image_url)
        ) {
          continue;
        }
        const fp = getQuestionFingerprint(item);
        if (seenFp.has(fp)) continue;
        seenFp.add(fp);
        results.push(item);
      }

      for (const q of pyqRes.data || []) {
        const qNo = Number(q.question_number || 0);
        const sec = SECTION_CONFIG.find((s) => qNo >= s.min && qNo <= s.max);
        const item = {
          id: `pyq_${q.id}`,
          original_id: q.id,
          source_type: "pyq",
          section_key: sec?.key || "mixed",
          section_name: sec?.name || "Shift Paper PYQ",
          paper_id: q.paper_id,
          question_number: q.question_number,
          question_text: normalizeClozeForAllClients(q.question_text || ""),
          option_a: (q.option_a || "").trim(),
          option_b: (q.option_b || "").trim(),
          option_c: (q.option_c || "").trim(),
          option_d: (q.option_d || "").trim(),
          correct_answer: normalizeAnswer(q.correct_answer),
          explanation: q.explanation || null,
        };
        if (!item.question_text || !item.option_a || !item.option_b || !item.option_c || !item.option_d) {
          continue;
        }
        const fp = getQuestionFingerprint(item);
        if (seenFp.has(fp)) continue;
        seenFp.add(fp);
        results.push(item);
      }

      return NextResponse.json({ success: true, total_count: results.length, questions: results.slice(0, limitNum) });
    }

    const rawCount = parseInt(searchParams.get("count") || "100", 10);
    const totalTarget = Math.min(200, Math.max(1, Number.isFinite(rawCount) ? rawCount : 100));
    const subjectParam = (searchParams.get("subject") || "mixed").toLowerCase(); // mixed | quant | reasoning | ga | english
    const sourceMode = (searchParams.get("source") || "both").toLowerCase(); // both | pyq | bank
    const topicIdParam = searchParams.get("topicId");
    const topicId = topicIdParam && /^\d+$/.test(topicIdParam) ? Number(topicIdParam) : null;
    const examTag = (searchParams.get("examTag") || "").trim();
    const difficulty = (searchParams.get("difficulty") || "all").toLowerCase(); // all | easy | medium | hard
    const imagesOnly = searchParams.get("imagesOnly") === "1";

    const fullQuestionSet: any[] = [];
    const seenFingerprints = new Set<string>();

    // When filtering by a specific topicId, imagesOnly, or difficulty, Question Bank has those columns
    const effectiveSourceMode =
      topicId || imagesOnly || (difficulty !== "all" && ["easy", "medium", "hard"].includes(difficulty))
        ? sourceMode === "pyq"
          ? "bank"
          : "bank"
        : sourceMode;

    // Fetch active Shift PYQ papers (filtered by examTag if supplied)
    let validPapers: Array<{ id: number; title: string }> = [];
    if (effectiveSourceMode !== "bank") {
      let paperQuery = supabaseAdmin
        .from("previous_papers")
        .select("id, title")
        .order("id", { ascending: true });
      if (examTag) {
        paperQuery = paperQuery.ilike("title", `%${examTag}%`);
      }
      const { data: papersData } = await paperQuery;
      validPapers = Array.isArray(papersData) ? papersData : [];
    }

    const paperMap = new Map<number, string>();
    const validPaperIds: number[] = [];
    validPapers.forEach((p: any) => {
      validPaperIds.push(p.id);
      paperMap.set(p.id, p.title);
    });

    // Fallback if previous_papers returned empty without an exam filter
    if (effectiveSourceMode !== "bank" && validPaperIds.length === 0 && !examTag) {
      const { data: distinctPapers } = await supabaseAdmin
        .from("paper_questions")
        .select("paper_id")
        .limit(1000);
      const ids = Array.from(new Set((distinctPapers || []).map((p: any) => p.paper_id)));
      validPaperIds.push(...ids);
    }

    // Determine target sections
    const activeSections =
      topicId
        ? SECTION_CONFIG.slice(0, 1) // Single pull by exact topicId
        : subjectParam !== "mixed" && subjectParam !== "all"
        ? SECTION_CONFIG.filter((s) => s.key === subjectParam)
        : SECTION_CONFIG;

    const basePerSec = Math.floor(totalTarget / activeSections.length);
    const remainder = totalTarget % activeSections.length;

    for (let sIdx = 0; sIdx < activeSections.length; sIdx++) {
      const sec = activeSections[sIdx];
      const targetForSec = basePerSec + (sIdx < remainder ? 1 : 0);

      let pyqQuota = 0;
      let qbQuota = targetForSec;
      if (effectiveSourceMode === "pyq") {
        pyqQuota = targetForSec;
        qbQuota = 0;
      } else if (effectiveSourceMode === "both") {
        pyqQuota = Math.ceil(targetForSec * 0.5);
        qbQuota = targetForSec - pyqQuota;
      }

      const secPyqs: any[] = [];
      const secQb: any[] = [];

      // 1. Shift PYQs pull
      if (effectiveSourceMode !== "bank" && validPaperIds.length > 0) {
        try {
          const randomPapers = shuffle(validPaperIds).slice(0, 14);
          const { data: pyqRows } = await supabaseAdmin
            .from("paper_questions")
            .select(
              "id, paper_id, question_number, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation"
            )
            .in("paper_id", randomPapers)
            .gte("question_number", sec.min)
            .lte("question_number", sec.max)
            .limit(Math.max(targetForSec * 3, 60));

          const shuffled = shuffle(pyqRows || []);
          for (const q of shuffled) {
            if (
              q.question_text &&
              (q.option_a || "").trim() &&
              (q.option_b || "").trim() &&
              (q.option_c || "").trim() &&
              (q.option_d || "").trim()
            ) {
              const paperTitle = paperMap.get(q.paper_id) || `PYQ Shift #${q.paper_id}`;
              const item = {
                id: `pyq_${q.id}`,
                section_key: sec.key,
                section_name: sec.name,
                question_text: q.question_text.trim(),
                option_a: (q.option_a || "").trim(),
                option_b: (q.option_b || "").trim(),
                option_c: (q.option_c || "").trim(),
                option_d: (q.option_d || "").trim(),
                correct_answer: normalizeAnswer(q.correct_answer),
                explanation: q.explanation
                  ? q.explanation.trim()
                  : `SSC Shift Question Solution (${paperTitle}, Q.${q.question_number}).`,
                source: paperTitle,
                source_type: "pyq",
              };
              const fp = getQuestionFingerprint(item);
              if (!seenFingerprints.has(fp)) {
                secPyqs.push({ item, fp });
              }
            }
          }
        } catch (err) {
          console.error(`Error fetching PYQs for ${sec.key}:`, err);
        }
      }

      // 2. Question Bank pull (supports topicId, examTag, difficulty, imagesOnly)
      if (effectiveSourceMode !== "pyq") {
        try {
          const qbSelect =
            "id, question_text, question_text_hi, image_url, option_a, option_b, option_c, option_d, option_a_image_url, option_b_image_url, option_c_image_url, option_d_image_url, correct_answer, explanation, topics!inner(id, title, subject_id)";
          const hasTightFilter = Boolean(topicId || examTag || imagesOnly || difficulty !== "all");

          let rowsToUse: any[] = [];
          if (hasTightFilter) {
            let qbQuery = supabaseAdmin
              .from("questions")
              .select(qbSelect)
              .eq("is_active", true);

            if (topicId) {
              qbQuery = qbQuery.eq("topic_id", topicId);
            } else {
              qbQuery = qbQuery.in("topics.subject_id", sec.qbSubjectIds);
            }
            if (examTag) {
              qbQuery = qbQuery.ilike("exam_tag", `%${examTag}%`);
            }
            if (difficulty !== "all" && ["easy", "medium", "hard"].includes(difficulty)) {
              qbQuery = qbQuery.eq("difficulty", difficulty);
            }
            if (imagesOnly) {
              qbQuery = qbQuery.not("image_url", "is", null).neq("image_url", "");
            }

            const { data: filteredRows } = await qbQuery.limit(Math.max(targetForSec * 4, 250));
            rowsToUse = filteredRows || [];
          } else {
            const qbWindow = Math.max(targetForSec * 2, 50);
            const qbPoolSize = await getQuestionBankPoolCount({ subjectIds: sec.qbSubjectIds });
            const randomOffset = pickRandomWindowOffset(qbPoolSize, qbWindow);
            const { data: qbRows } = await supabaseAdmin
              .from("questions")
              .select(qbSelect)
              .in("topics.subject_id", sec.qbSubjectIds)
              .eq("is_active", true)
              .order("id", { ascending: true })
              .range(randomOffset, randomOffset + qbWindow - 1);

            rowsToUse =
              qbRows && qbRows.length > 0
                ? qbRows
                : (
                    await supabaseAdmin
                      .from("questions")
                      .select(qbSelect)
                      .in("topics.subject_id", sec.qbSubjectIds)
                      .eq("is_active", true)
                      .limit(targetForSec * 2)
                  ).data || [];
          }

          const shuffled = shuffle(rowsToUse);
          for (const q of shuffled) {
            if (
              q.question_text &&
              ((q.option_a || "").trim() || q.option_a_image_url) &&
              ((q.option_b || "").trim() || q.option_b_image_url) &&
              ((q.option_c || "").trim() || q.option_c_image_url) &&
              ((q.option_d || "").trim() || q.option_d_image_url)
            ) {
              const topicObj: any = Array.isArray(q.topics) ? q.topics[0] : q.topics;
              const resolvedSec =
                SECTION_CONFIG.find((s) => s.qbSubjectIds.includes(Number(topicObj?.subject_id))) || sec;
              const item = {
                id: `qb_${q.id}`,
                section_key: resolvedSec.key,
                section_name: resolvedSec.name,
                question_text: q.question_text.trim(),
                question_text_hi: q.question_text_hi ? q.question_text_hi.trim() : undefined,
                image_url: q.image_url || null,
                option_a: (q.option_a || "").trim(),
                option_b: (q.option_b || "").trim(),
                option_c: (q.option_c || "").trim(),
                option_d: (q.option_d || "").trim(),
                option_a_image_url: q.option_a_image_url || null,
                option_b_image_url: q.option_b_image_url || null,
                option_c_image_url: q.option_c_image_url || null,
                option_d_image_url: q.option_d_image_url || null,
                correct_answer: normalizeAnswer(q.correct_answer),
                explanation: q.explanation
                  ? q.explanation.trim()
                  : "Detailed SSCZONE question bank solution.",
                source: `Question Bank: ${topicObj?.title || "Practice"}`,
                source_type: "bank",
              };
              const fp = getQuestionFingerprint(item);
              if (!seenFingerprints.has(fp)) {
                secQb.push({ item, fp });
              }
            }
          }
        } catch (err) {
          console.error(`Error fetching QB for ${sec.key}:`, err);
        }
      }

      // Add up to pyqQuota from PYQs
      let secAdded = 0;
      let pyqCount = 0;
      let qbCount = 0;

      for (const { item, fp } of secPyqs) {
        if (pyqCount >= pyqQuota) break;
        seenFingerprints.add(fp);
        fullQuestionSet.push(item);
        pyqCount++;
        secAdded++;
      }

      // Add up to qbQuota from Question Bank
      for (const { item, fp } of secQb) {
        if (qbCount >= qbQuota || secAdded >= targetForSec) break;
        if (!seenFingerprints.has(fp)) {
          seenFingerprints.add(fp);
          fullQuestionSet.push(item);
          qbCount++;
          secAdded++;
        }
      }

      // Reciprocal fallback when sourceMode is "both"
      if (effectiveSourceMode === "both" && secAdded < targetForSec) {
        for (const { item, fp } of secPyqs) {
          if (secAdded >= targetForSec) break;
          if (!seenFingerprints.has(fp)) {
            seenFingerprints.add(fp);
            fullQuestionSet.push(item);
            pyqCount++;
            secAdded++;
          }
        }
      }
      if (effectiveSourceMode === "both" && secAdded < targetForSec) {
        for (const { item, fp } of secQb) {
          if (secAdded >= targetForSec) break;
          if (!seenFingerprints.has(fp)) {
            seenFingerprints.add(fp);
            fullQuestionSet.push(item);
            qbCount++;
            secAdded++;
          }
        }
      }
    }

    const shuffledSet = shuffle(fullQuestionSet).slice(0, totalTarget);

    const finalList = shuffledSet.map((q, idx) => ({
      ...q,
      question_text: normalizeClozeForAllClients(q.question_text || ""),
      serial_number: idx + 1,
      id: `q_${Date.now()}_${idx + 1}`,
    }));

    return NextResponse.json({
      success: true,
      total_count: finalList.length,
      distribution: {
        reasoning: finalList.filter((q) => q.section_key === "reasoning").length,
        ga: finalList.filter((q) => q.section_key === "ga").length,
        quant: finalList.filter((q) => q.section_key === "quant").length,
        english: finalList.filter((q) => q.section_key === "english").length,
      },
      sources: {
        pyq_count: finalList.filter((q) => q.source_type === "pyq").length,
        bank_count: finalList.filter((q) => q.source_type === "bank").length,
      },
      answer_key_counts: {
        A: finalList.filter((q) => q.correct_answer === "A").length,
        B: finalList.filter((q) => q.correct_answer === "B").length,
        C: finalList.filter((q) => q.correct_answer === "C").length,
        D: finalList.filter((q) => q.correct_answer === "D").length,
      },
      questions: finalList,
    });
  } catch (error: any) {
    console.error("Flexible quiz generator error:", error);
    return NextResponse.json(
      { error: "Failed to generate questions", details: error.message },
      { status: 500 }
    );
  }
}
