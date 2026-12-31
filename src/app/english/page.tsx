import EnglishStudioClient from "@/components/EnglishStudioClient";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  ENGLISH_TOPIC_META,
  FALLBACK_QUIZ_QUESTIONS,
  enrichVocabWord,
  type ConfusingPair,
  type EnglishBlogCard,
  type EnglishTopicSummary,
  type GrammarRuleCard,
  type IdiomItem,
  type LiveEnglishQuestion,
  type OwsItem,
  type PhrasalVerbItem,
} from "@/lib/english-studio-data";
import { fetchEnglishStudioFromCF } from "@/lib/english-cf-client";
import { DEFAULT_ENGLISH_UI_CONFIG } from "@/lib/english-studio-config";
import AdBannerSlot from "@/components/AdBannerSlot";

export const revalidate = 60;

const QUIZ_TOPIC_IDS = [254, 255, 256, 257, 258, 259, 260, 261];
const OPTION_MAP: Record<string, 0 | 1 | 2 | 3> = { A: 0, B: 1, C: 2, D: 3 };

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default async function EnglishStudioPage() {
  let topics: EnglishTopicSummary[] = [];
  let totalQuestions = 0;
  let englishBlogs: EnglishBlogCard[] = [];
  let quizPool: LiveEnglishQuestion[] = [];

  const cfStudio = await fetchEnglishStudioFromCF(60, false);
  const vocabWords = cfStudio.words.map(enrichVocabWord);
  const editorialPassages = cfStudio.passages;
  const uiConfig = cfStudio.config || DEFAULT_ENGLISH_UI_CONFIG;
  const cfQuestions: LiveEnglishQuestion[] = cfStudio.customQuestions || [];
  const customLists = {
    idioms: (cfStudio.lists?.idioms || []).map((x) => x.payload as unknown as IdiomItem).filter((x) => x?.idiom),
    ows: (cfStudio.lists?.ows || []).map((x) => x.payload as unknown as OwsItem).filter((x) => x?.term),
    phrasal: (cfStudio.lists?.phrasal || []).map((x) => x.payload as unknown as PhrasalVerbItem).filter((x) => x?.verb),
    pairs: (cfStudio.lists?.pairs || []).map((x) => x.payload as unknown as ConfusingPair).filter((x) => x?.wordA && x?.wordB),
    rules: (cfStudio.lists?.rules || []).map((x) => x.payload as unknown as GrammarRuleCard).filter((x) => x?.title),
  };

  try {
    const { data: topicRows } = await supabaseAdmin
      .from("topics")
      .select("id, slug, title")
      .eq("subject_id", 2)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    const activeTopics = topicRows || [];
    const topicTitleById = new Map<number, { title: string; slug: string }>();
    for (const t of activeTopics) {
      topicTitleById.set(t.id, { title: t.title, slug: t.slug });
    }

    const countResults = await Promise.all(
      activeTopics.map(async (t) => {
        const { count } = await supabaseAdmin
          .from("questions")
          .select("*", { count: "exact", head: true })
          .eq("topic_id", t.id)
          .eq("is_active", true);
        return { t, count: count || 0 };
      })
    );

    topics = countResults
      .filter((r) => r.count > 0)
      .map(({ t, count }) => {
        const meta = ENGLISH_TOPIC_META[t.slug] || {
          avgPerPaper: "1–2 Q",
          weightageNote: "Exam-focused MCQ practice",
          kind: "Vocab" as const,
        };
        totalQuestions += count;
        return {
          id: t.id,
          slug: t.slug,
          title: t.title,
          questionCount: count,
          avgPerPaper: meta.avgPerPaper,
          weightageNote: meta.weightageNote,
          kind: meta.kind,
        };
      })
      .sort((a, b) => b.questionCount - a.questionCount);

    const { data: blogRows } = await supabaseAdmin
      .from("blogs")
      .select("slug, title, excerpt")
      .eq("is_published", true)
      .ilike("slug", "english-%")
      .order("title", { ascending: true })
      .limit(24);

    englishBlogs = (blogRows || []).map((b) => ({
      slug: b.slug,
      title: b.title,
      excerpt: b.excerpt || "Complete English chapter guide with exam rules & examples.",
    }));

    const quizRowsPerTopic = await Promise.all(
      QUIZ_TOPIC_IDS.map(async (tid) => {
        const { data } = await supabaseAdmin
          .from("questions")
          .select("id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, exam_tag, difficulty, image_url")
          .eq("topic_id", tid)
          .eq("is_active", true)
          .is("image_url", null)
          .order("id", { ascending: false })
          .limit(3);
        return data || [];
      })
    );

    // Round-robin interleave so every 5-Q slice mixes 5 distinct English topics
    const interleaved: (typeof quizRowsPerTopic)[number] = [];
    const maxLen = Math.max(0, ...quizRowsPerTopic.map((arr) => arr.length));
    for (let i = 0; i < maxLen; i++) {
      for (const bucket of quizRowsPerTopic) {
        if (bucket[i]) interleaved.push(bucket[i]);
      }
    }

    for (const q of interleaved) {
      const idx = OPTION_MAP[String(q.correct_answer || "").trim().toUpperCase()];
      const qt = stripHtml(String(q.question_text || ""));
      if (idx === undefined || !qt || !q.option_a || !q.option_b || !q.option_c || !q.option_d) continue;
      const meta = topicTitleById.get(q.topic_id) || { title: "English", slug: "ssc-synonym" };
      quizPool.push({
        id: q.id,
        topicTitle: meta.title,
        topicSlug: meta.slug,
        questionText: qt,
        options: [
          stripHtml(String(q.option_a)),
          stripHtml(String(q.option_b)),
          stripHtml(String(q.option_c)),
          stripHtml(String(q.option_d)),
        ],
        correctIndex: idx,
        explanation: stripHtml(String(q.explanation || "Review the rule and context to lock in this answer.")),
        examTag: q.exam_tag || "SSC PYQ",
        difficulty: q.difficulty || "medium",
      });
    }
  } catch (err) {
    console.warn("EnglishStudioPage DB load fallback:", err);
  }

  let finalQuizPool: LiveEnglishQuestion[] = [];
  if (uiConfig.quizSourceMode === "cf_only") {
    finalQuizPool = cfQuestions.length > 0 ? cfQuestions : quizPool.length >= 5 ? quizPool : FALLBACK_QUIZ_QUESTIONS;
  } else if (uiConfig.quizSourceMode === "supabase_only") {
    finalQuizPool = quizPool.length >= 5 ? quizPool : FALLBACK_QUIZ_QUESTIONS;
  } else {
    finalQuizPool = [...cfQuestions, ...(quizPool.length >= 5 ? quizPool : FALLBACK_QUIZ_QUESTIONS)];
  }

  const englishSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "SSCZone English — Daily Vocabulary, Editorial & Comprehension",
        url: "https://ssczone.com/english",
        inLanguage: "en-IN",
        description:
          "Free exam-focused English learning hub with daily vocabulary, Hindi meanings, audio pronunciation, interactive reading comprehension editorials, idioms, OWS, phrasal verbs, grammar guides, and live PYQ practice.",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "English", item: "https://ssczone.com/english" },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: uiConfig.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(englishSchema) }}
      />
      <EnglishStudioClient
        vocabWords={vocabWords}
        editorialPassages={editorialPassages}
        topics={topics}
        totalQuestions={totalQuestions || 7391}
        englishBlogs={englishBlogs}
        quizPool={finalQuizPool}
        uiConfig={uiConfig}
        customLists={customLists}
      />
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <AdBannerSlot slotKey="english_bottom" />
      </div>
    </>
  );
}
