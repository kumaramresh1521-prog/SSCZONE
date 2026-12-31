import { createClient } from "@/lib/supabase-server";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import PracticeClient from "./PracticeClient";
import { buildPageMetadata } from "@/lib/seo-store";
import { fetchAllQuestionsByTopics } from "@/lib/question-queries";

export async function generateMetadata({ params }: { params: Promise<{ topicId: string }> }): Promise<Metadata> {
  const { topicId } = await params;
  const isNumeric = /^\d+$/.test(topicId);
  let topicBaseTitle = "SSC Topic";
  let canonicalSlug = topicId;
  let shouldNoindex = false;
  try {
    const supabase = await createClient();
    let matchedTopic: { id: number; title: string; slug: string | null; subject_id?: number } | null = null;
    if (isNumeric) {
      const { data } = await supabase.from("topics").select("id, title, slug, subject_id").eq("id", topicId).maybeSingle();
      matchedTopic = data;
    } else {
      let { data } = await supabase.from("topics").select("id, title, slug, subject_id").eq("slug", topicId).maybeSingle();
      if (!data) {
        let baseSlug = topicId.replace(/^ssc-(cgl|cpo|chsl)-/, "").replace(/^ssc-/, "");
        if (baseSlug === "lines-and-angles" || baseSlug === "geometry-question") {
          baseSlug = "geometry";
        }
        const cleanTitle = baseSlug.replace(/-/g, " ");
        const wildcardTitle = `%${cleanTitle.trim().replace(/\s+/g, "%")}%`;
        const isAlgebra = /algeb/i.test(baseSlug);
        const orFilter = isAlgebra
          ? `slug.eq.ssc-${baseSlug},slug.ilike.%algeb%,title.ilike.%algeb%`
          : `slug.eq.ssc-${baseSlug},slug.eq.${baseSlug},slug.ilike.%-${baseSlug},title.ilike.${cleanTitle},title.ilike.${wildcardTitle}`;
        const { data: fallbackData } = await supabase
          .from("topics")
          .select("id, title, slug, subject_id")
          .in("subject_id", [1, 2, 3, 4])
          .or(orFilter)
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle();
        data = fallbackData;
      }
      matchedTopic = data;
    }

    if (matchedTopic) {
      if (matchedTopic.title) topicBaseTitle = matchedTopic.title;
      if (matchedTopic.slug) canonicalSlug = matchedTopic.slug;

      // Check direct question count: if empty, canonicalize shared CHSL/CPO topics to the master topic
      // with questions (prevents 3x duplicate canonical conflicts), or noindex truly empty chapters.
      const { count: directCount } = await supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("topic_id", matchedTopic.id)
        .eq("is_active", true);

      if ((directCount || 0) === 0) {
        const { data: siblingTopics } = await supabase
          .from("topics")
          .select("id, slug")
          .ilike("title", matchedTopic.title.trim())
          .neq("id", matchedTopic.id)
          .order("id", { ascending: true });

        let masterSlug: string | null = null;
        for (const sib of siblingTopics || []) {
          const { count: sibCount } = await supabase
            .from("questions")
            .select("id", { count: "exact", head: true })
            .eq("topic_id", sib.id)
            .eq("is_active", true);
          if ((sibCount || 0) > 0 && sib.slug) {
            masterSlug = sib.slug;
            break;
          }
        }
        if (masterSlug) {
          canonicalSlug = masterSlug;
        } else {
          shouldNoindex = true;
        }
      }
    }
  } catch {}

  const topicHeading = topicBaseTitle === "SSC Topic" ? "Practice MCQs" : `${topicBaseTitle} MCQs Practice`;
  const meta = await buildPageMetadata(`/practice/${canonicalSlug}`, {
    title: `${topicHeading} — Bilingual Test & Solutions`,
    description: `Practice ${topicBaseTitle} MCQs topic-by-topic for SSC CGL, CHSL, CPO, MTS & Railways with instant bilingual explanations, formulas, and timed tests.`,
  });
  if (shouldNoindex) {
    return {
      ...meta,
      robots: { index: false, follow: true },
    };
  }
  return meta;
}

export const revalidate = 1800; // 30-minute ISR cache

export default async function PracticePage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  const supabase = await createClient();

  const isNumeric = /^\d+$/.test(topicId);
  let topic: any = null;

  if (isNumeric) {
    const { data } = await supabase
      .from("topics")
      .select("*, subjects(id, title, exam_id, exams(id, title, slug))")
      .eq("id", topicId)
      .maybeSingle();
    topic = data;
  } else {
    const { data } = await supabase
      .from("topics")
      .select("*, subjects(id, title, exam_id, exams(id, title, slug))")
      .eq("slug", topicId)
      .maybeSingle();
    topic = data;

    // Fallback 1: If old URL had random number suffix (e.g. number-system-6011-0), strip it and find matching topic
    if (!topic && /-\d+(-\d+)*$/.test(topicId)) {
      const strippedSlug = topicId.replace(/-\d+(-\d+)*$/, "");
      const { data: fallbackTopic } = await supabase
        .from("topics")
        .select("*, subjects(id, title, exam_id, exams(id, title, slug))")
        .eq("slug", strippedSlug)
        .maybeSingle();
      if (fallbackTopic) {
        redirect(`/practice/${fallbackTopic.slug}`);
      }
    }

    // Fallback 2: Universal SSC resolver (e.g. 'ssc-cgl-foo', 'ssc-cpo-foo', 'ssc-chsl-foo', or 'foo' -> 'ssc-foo')
    if (!topic) {
      let baseSlug = topicId.replace(/^ssc-(cgl|cpo|chsl)-/, "").replace(/^ssc-/, "");
      if (baseSlug === "lines-and-angles" || baseSlug === "geometry-question") {
        baseSlug = "geometry";
      }
      const cleanTitle = baseSlug.replace(/-/g, " ");
      const wildcardTitle = `%${cleanTitle.trim().replace(/\s+/g, "%")}%`;
      const isAlgebra = /algeb/i.test(baseSlug);
      const orFilter = isAlgebra
        ? `slug.eq.ssc-${baseSlug},slug.ilike.%algeb%,title.ilike.%algeb%`
        : `slug.eq.ssc-${baseSlug},slug.eq.${baseSlug},slug.ilike.%-${baseSlug},title.ilike.${cleanTitle},title.ilike.${wildcardTitle}`;
      const { data: fallbackTopic } = await supabase
        .from("topics")
        .select("*, subjects(id, title, exam_id, exams(id, title, slug))")
        .in("subject_id", [1, 2, 3, 4])
        .or(orFilter)
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (fallbackTopic) {
        redirect(`/practice/${fallbackTopic.slug}`);
      }
    }
  }

  if (!topic) notFound();

  // If visited via raw numeric ID (e.g. /practice/182) or non-canonical slug, 301 redirect to clean SEO slug
  if (topic.slug && topicId !== topic.slug) {
    redirect(`/practice/${topic.slug}`);
  }

  // Fetch full syllabus for left sidebar navigation
  const examId = topic.subjects?.exam_id;
  let fullSyllabus: any[] = [];
  if (examId) {
    const { data: subjectsData } = await supabase
      .from("subjects")
      .select("*, topics(*)")
      .eq("exam_id", examId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    
    // Sort nested topics by id ascending and filter inactive
    if (subjectsData) {
      subjectsData.forEach((s: any) => {
        if (s.topics) {
          s.topics = s.topics.filter((t: any) => t.is_active !== false).sort((a: any, b: any) => a.id - b.id);
        }
      });
    }
    fullSyllabus = subjectsData ?? [];
  }

  let hasSubscription = false;
  if (!topic.is_free) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gte("expires_at", new Date().toISOString())
        .maybeSingle();
      hasSubscription = !!sub;
    }
  }

  if (!topic.is_free && !hasSubscription) {
    return <PracticeClient topic={topic} questions={[]} locked={true} fullSyllabus={fullSyllabus} />;
  }

  // 1. Fetch direct questions for this topic (paginated beyond Supabase's 1,000-row default limit)
  let { data: questions } = await fetchAllQuestionsByTopics(supabase, topic.id, { activeOnly: true });

  // 2. Intelligent Auto-Sync: If this topic has no questions yet, automatically share from matching chapter in other exams (e.g. CGL <-> CHSL)
  if (!questions || questions.length === 0) {
    const { data: siblingTopics } = await supabase
      .from("topics")
      .select("id")
      .ilike("title", topic.title.trim());

    if (siblingTopics && siblingTopics.length > 0) {
      const siblingIds = siblingTopics.map((t: any) => t.id);
      const { data: sharedQs } = await fetchAllQuestionsByTopics(supabase, siblingIds, { activeOnly: true });

      if (sharedQs && sharedQs.length > 0) {
        questions = sharedQs;
      }
    }
  }

  return <PracticeClient topic={topic} questions={questions ?? []} locked={false} fullSyllabus={fullSyllabus} />;
}
