import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Layers,
  Newspaper,
  Search,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import { getHomepageConfigAsync } from "@/lib/homepage-store";
import { getMobileAppReleaseInfo } from "@/lib/mobile-app-release";
import { supabaseAdmin } from "@/lib/supabase-admin";
import PreparationRoadmapSection from "@/components/PreparationRoadmapSection";
import MobileAppShowcaseSection from "@/components/MobileAppShowcaseSection";
import {
  DualSpotlightSection,
  PlatformBentoSection,
  RecentShiftPapersSection,
  SubjectBankSection,
  type HomePaperPreview,
  type HomeSubjectSummary,
} from "@/components/HomepageShowcase";

export const revalidate = 300; // 5-minute ISR cache to protect database egress

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/");
}

interface ExamItem {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  is_active?: boolean | null;
  sort_order?: number | null;
}

const FALLBACK_EXAMS: ExamItem[] = [
  {
    id: 1,
    title: "SSC CGL",
    description: "Inspector (CGST/Examiner/PO), ASO (CSS/MEA/IB), Sub-Inspector (CBI), Tax Assistant & Group B/C Officers.",
    slug: "ssc-cgl",
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    title: "SSC CHSL",
    description: "Lower Division Clerk (LDC), Junior Secretariat Assistant (JSA), and Data Entry Operator (DEO).",
    slug: "ssc-chsl",
    is_active: true,
    sort_order: 2,
  },
];

const FEATURED_TOPIC_CHIPS: Record<string, Array<{ title: string; slug: string }>> = {
  mathematics: [
    { title: "Geometry", slug: "ssc-geometry" },
    { title: "Surface Area & Volume", slug: "ssc-surface-area-and-volume" },
    { title: "Time, Speed & Distance", slug: "ssc-time-speed-and-distance" },
    { title: "Simplification", slug: "ssc-simplification" },
  ],
  english: [
    { title: "Cloze Test", slug: "ssc-cloze-test" },
    { title: "Sentence Improvement", slug: "ssc-sentence-improvement" },
    { title: "Synonym", slug: "ssc-synonym" },
    { title: "Idioms & Phrases", slug: "ssc-idioms-and-phrases" },
  ],
  "reasoning-": [
    { title: "Analogy or Similarity", slug: "ssc-analogy-or-similarity" },
    { title: "Paper Folding & Cutting", slug: "ssc-paper-folding-and-cutting" },
    { title: "Coding – Decoding", slug: "ssc-coding-decoding" },
    { title: "Blood Relationship", slug: "ssc-blood-relationship" },
  ],
  "general-knowledge": [
    { title: "Static GK", slug: "ssc-static-gk" },
    { title: "Physics", slug: "ssc-physics" },
    { title: "Geography", slug: "ssc-geography" },
    { title: "Indian Polity", slug: "ssc-indian-polity-constitution" },
  ],
};

interface HomeDataSnapshot {
  allExams: ExamItem[];
  homeBlogs: Array<{
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    keywords?: string | null;
    image_url?: string | null;
  }>;
  recentPapers: HomePaperPreview[];
  subjectSummaries: HomeSubjectSummary[];
  totalTopicMcqs: number;
  totalPaperMcqs: number;
  totalPapers: number;
  totalBlogs: number;
  totalActiveTopics: number;
  englishMcqCount: number;
  fetchedAt: number;
}

const HOME_CACHE_TTL_MS = 10 * 60 * 1000;
let homeDataCache: HomeDataSnapshot | null = null;

export default async function Home() {
  const [homeConfig, appRelease] = await Promise.all([
    getHomepageConfigAsync(),
    getMobileAppReleaseInfo(),
  ]);

  let snapshot: HomeDataSnapshot;
  if (homeDataCache && Date.now() - homeDataCache.fetchedAt < HOME_CACHE_TTL_MS) {
    snapshot = homeDataCache;
  } else {
    let allExams: ExamItem[] = FALLBACK_EXAMS;
    let homeBlogs: HomeDataSnapshot["homeBlogs"] = [];
    let recentPapers: HomePaperPreview[] = [];
    let subjectSummaries: HomeSubjectSummary[] = [];
    let totalTopicMcqs = 20480;
    let totalPaperMcqs = 19400;
    let totalPapers = 194;
    let totalBlogs = 22;
    let totalActiveTopics = 51;
    let englishMcqCount = 7391;
    let dbOk = true;

    try {
      const [
        examsRes,
        blogsRes,
        blogsCountRes,
        papersRes,
        papersCountRes,
        qCountRes,
        pqCountRes,
        subsRes,
        topicsRes,
      ] = await Promise.all([
        supabaseAdmin
          .from("exams")
          .select("id, title, slug, description, is_active, sort_order")
          .order("sort_order", { ascending: true }),
        supabaseAdmin
          .from("blogs")
          .select("id, title, slug, excerpt, keywords, image_url, created_at")
          .eq("is_published", true)
          .not("keywords", "ilike", "%system-report%")
          .not("slug", "ilike", "sys-report%")
          .order("created_at", { ascending: false })
          .limit(6),
        supabaseAdmin
          .from("blogs")
          .select("*", { count: "exact", head: true })
          .eq("is_published", true)
          .not("keywords", "ilike", "%system-report%")
          .not("slug", "ilike", "sys-report%"),
        supabaseAdmin
          .from("previous_papers")
          .select("id, title, year, total_questions, duration_minutes")
          .eq("is_active", true)
          .order("year", { ascending: false })
          .order("id", { ascending: false })
          .limit(6),
        supabaseAdmin
          .from("previous_papers")
          .select("*", { count: "exact", head: true })
          .eq("is_active", true),
        supabaseAdmin.from("questions").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabaseAdmin.from("paper_questions").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("subjects").select("id, title, slug").eq("exam_id", 1).order("sort_order", { ascending: true }),
        supabaseAdmin.from("topics").select("id, subject_id, slug, title").eq("is_active", true),
      ]);

      if (examsRes.data && examsRes.data.length > 0) allExams = examsRes.data;
      if (blogsRes.data) homeBlogs = blogsRes.data;
      if (typeof blogsCountRes.count === "number") totalBlogs = blogsCountRes.count;
      if (papersRes.data) recentPapers = papersRes.data;
      if (typeof papersCountRes.count === "number") totalPapers = papersCountRes.count;
      if (typeof qCountRes.count === "number") totalTopicMcqs = qCountRes.count;
      if (typeof pqCountRes.count === "number") totalPaperMcqs = pqCountRes.count;

      const cglSubjects = subsRes.data || [];
      const allActiveTopics = topicsRes.data || [];
      const cglTopics = allActiveTopics.filter((t) => cglSubjects.some((s) => s.id === t.subject_id));
      if (cglTopics.length > 0) totalActiveTopics = cglTopics.length;

      // Only 4 subject-level count queries (instead of 51 per-topic HEAD requests!)
      const subjectTotals = await Promise.all(
        cglSubjects.map(async (s) => {
          const myTopics = cglTopics.filter((t) => t.subject_id === s.id);
          const ids = myTopics.map((t) => t.id);
          let count = 0;
          if (ids.length > 0) {
            const { count: c } = await supabaseAdmin
              .from("questions")
              .select("*", { count: "exact", head: true })
              .in("topic_id", ids)
              .eq("is_active", true);
            count = c || 0;
          }
          if (s.slug === "english" && count > 0) englishMcqCount = count;
          const bySlug = new Map(myTopics.map((t) => [t.slug, t]));
          const curated = (FEATURED_TOPIC_CHIPS[s.slug.toLowerCase()] || [])
            .filter((chip) => bySlug.has(chip.slug))
            .map((chip) => ({ title: chip.title, slug: chip.slug, count: 0 }));
          const topTopics =
            curated.length > 0
              ? curated
              : myTopics.slice(0, 4).map((t) => ({ title: t.title, slug: t.slug, count: 0 }));
          return {
            id: s.id,
            title: s.title,
            slug: s.slug,
            topicCount: myTopics.length,
            questionCount: count,
            topTopics,
          };
        })
      );

      subjectSummaries = subjectTotals.filter((s) => s.questionCount > 0);
    } catch (err) {
      dbOk = false;
      console.warn("Homepage live stats fallback:", err);
    }

    snapshot = {
      allExams,
      homeBlogs,
      recentPapers,
      subjectSummaries,
      totalTopicMcqs,
      totalPaperMcqs,
      totalPapers,
      totalBlogs,
      totalActiveTopics,
      englishMcqCount,
      fetchedAt: Date.now(),
    };
    if (dbOk) homeDataCache = snapshot;
  }

  const {
    allExams,
    homeBlogs,
    recentPapers,
    subjectSummaries,
    totalTopicMcqs,
    totalPaperMcqs,
    totalPapers,
    totalBlogs,
    totalActiveTopics,
    englishMcqCount,
  } = snapshot;

  const totalAllQuestions = totalTopicMcqs + totalPaperMcqs;
  const activeExams = allExams.filter((e) => Boolean(e.is_active));
  const flagshipExam =
    activeExams.find((e) => e.slug === "ssc-cgl" || e.title.toLowerCase().includes("cgl")) ||
    activeExams[0] ||
    FALLBACK_EXAMS[0];
  const upcomingExams = allExams.filter((e) => !e.is_active);
  const maxUpcoming = homeConfig.targetExamsSection?.maxUpcomingDisplay || 0;
  const visibleUpcoming = maxUpcoming > 0 ? upcomingExams.slice(0, maxUpcoming) : upcomingExams;

  const features = [
    {
      title: "Notification Syllabus Aligned",
      desc: "Every chapter and shift paper is mapped strictly to the SSC exam syllabus — zero fluff.",
      icon: Layers,
    },
    {
      title: "Verified Step-by-Step Explanations",
      desc: "Practice standard reference & PYQ questions with clear solutions, formulas, and shortcuts.",
      icon: BookOpen,
    },
    {
      title: "Bilingual English + Hindi Mode",
      desc: "Switch cleanly between English and Hindi while keeping equations and diagrams intact.",
      icon: BrainCircuit,
    },
    {
      title: "Real CBT Score & Negative Marking",
      desc: "Live countdown timer, question palette, instant accuracy analysis, and Android app sync.",
      icon: Trophy,
    },
  ];

  const faqs = [
    {
      q: "What is available for free on SSCZone?",
      a: `You get full free access to ${totalAllQuestions.toLocaleString("en-IN")}+ verified questions (${totalTopicMcqs.toLocaleString("en-IN")}+ topic MCQs + ${totalPaperMcqs.toLocaleString("en-IN")}+ PYQ shift questions), ${totalPapers} active shift papers, SSCZone English (daily vocabulary, editorial RC & dictionary), All-Exam Photo & Signature Resizer (11 exams + custom KB), Typing Practice, Daily Quiz, Speed Test, Syllabus Tracker, and ${totalBlogs} master study guides.`,
    },
    {
      q: "Can I practice in Hindi as well as English?",
      a: "Yes. Topic MCQs and previous year shift papers support English and Hindi practice, and SSCZone English pairs every daily word and editorial RC passage with Devanagari pronunciation, Hindi meaning, and Hinglish tricks.",
    },
    {
      q: "Is the Photo & Signature Resizer safe for personal photos?",
      a: "Yes — 100% private. Every photo and signature resize/compression for India Post GDS, SSC, RRB (30–49 KB), UPSC, IBPS, NEET 4×6, JEE Main, and custom KB sizes runs strictly inside your browser using HTML5 Canvas with zero server upload.",
    },
    {
      q: "Which exams are live right now and what is coming next?",
      a: "SSC CGL and SSC CHSL are live for structured topic & shift-paper practice, alongside universal tools for India Post GDS, RRB, UPSC, IBPS/SBI, NEET UG, and JEE Main. Additional SSC exams (CPO, MTS, GD, Steno, Selection Post) will be added as verified question sets are ready.",
    },
  ];

  const homeFaqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F6F8FC] text-slate-900 font-sans antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema) }}
      />
      {/* ══════════════════════════════════════════════════════════ */}
      {/* 1. COMMAND HERO (2-Column Midnight Navy → Royal Indigo)    */}
      {/* ══════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B1224] via-[#172554] to-[#312E81] text-white pt-7 pb-14 md:pt-14 md:pb-24 px-4">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy + Search + CTAs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-[11px] font-black tracking-wide">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span>SSC CGL 2026 &amp; Govt Exam Prep · 100% Free</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
              Master SSC Exams,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-200">
                All in One Place
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed font-medium">
              Practice <strong className="text-white">{totalAllQuestions.toLocaleString("en-IN")}+</strong> bilingual questions,{" "}
              <strong className="text-white">{totalPapers}</strong> shift papers, daily English vocabulary &amp; editorial RC, typing tests, and instant photo/signature resizers for 11 govt exams.
            </p>

            {/* Universal Search Bar (Zero-JS native GET /search) */}
            <form action="/search" method="GET" className="max-w-xl">
              <div className="flex items-center bg-white rounded-full p-1 pl-3.5 sm:p-1.5 sm:pl-4 shadow-2xl ring-4 ring-white/10">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search words, papers, questions, exams..."
                  className="w-full min-w-0 bg-transparent px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition-colors shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Quick Action CTAs */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <Link
                href={`/exams/${flagshipExam.slug}`}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-lg transition-all whitespace-nowrap"
              >
                <Target className="h-4 w-4 shrink-0" />
                <span>Start Practice</span>
                <ArrowRight className="h-3.5 w-3.5 hidden sm:inline shrink-0" />
              </Link>
              <Link
                href="/papers?exam=cgl"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-bold text-white transition-all whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4 text-amber-300 shrink-0" />
                <span>Shift Papers</span>
              </Link>
              <Link
                href="/download-app"
                className="col-span-2 sm:col-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-lg transition-all whitespace-nowrap"
              >
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>Get Android App (Free)</span>
              </Link>
            </div>

            {/* Trending Quick Links (smooth swipe strip on mobile) */}
            <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 text-[11px] font-bold pt-1 -mx-4 px-4 sm:mx-0 sm:px-0">
              <span className="text-slate-300 shrink-0 whitespace-nowrap">Quick Jump:</span>
              {[
                { label: "Current Affairs", href: "/current-affairs" },
                { label: "Daily Vocab", href: "/vocab" },
                { label: "English", href: "/english" },
                { label: "Daily Quiz", href: "/daily-quiz" },
                { label: "Photo Resizer", href: "/toolkit/resizer" },
                { label: "Typing Test", href: "/typing" },
              ].map((q) => (
                <Link
                  key={q.href}
                  href={q.href}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-colors shrink-0 whitespace-nowrap"
                >
                  {q.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right: "Today on SSCZone" Live Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white text-slate-900 p-5 sm:p-6 shadow-2xl border border-white/30 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-700">
                    Start Right Now
                  </span>
                  <h2 className="text-lg font-black text-slate-900">Today on SSCZone</h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black">
                  LIVE · FREE
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    title: "Daily Current Affairs & Quiz",
                    sub: "Bilingual news, Static GK & practice quiz",
                    href: "/current-affairs",
                    icon: Newspaper,
                    cls: "bg-blue-50 text-blue-700",
                    tag: "DAILY",
                  },
                  {
                    title: "Daily Vocabulary & English",
                    sub: "Illustrated words, Hindi, Flashcards & RC",
                    href: "/vocab",
                    icon: Languages,
                    cls: "bg-indigo-50 text-indigo-700",
                    tag: "NEW",
                  },
                  {
                    title: "SSC CGL 2026 Shift Papers",
                    sub: `${totalPapers} papers · Timed CBT mode`,
                    href: "/papers?exam=cgl",
                    icon: FileSpreadsheet,
                    cls: "bg-emerald-50 text-emerald-700",
                    tag: "PYQ",
                  },
                  {
                    title: "All-Exam Photo & Sig Resizer",
                    sub: "GDS, SSC, RRB, UPSC, IBPS, NEET, JEE",
                    href: "/toolkit/resizer",
                    icon: ImageIcon,
                    cls: "bg-teal-50 text-teal-700",
                    tag: "11 EXAMS",
                  },
                  {
                    title: "Daily Quiz & Typing Practice",
                    sub: "25-Q speed test + 2000-key DEST test",
                    href: "/daily-quiz",
                    icon: Keyboard,
                    cls: "bg-amber-50 text-amber-800",
                    tag: "FREE",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200/90 hover:border-blue-400 hover:bg-blue-50/40 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.cls}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-blue-700 truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium truncate">{item.sub}</div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                        {item.tag}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 2. FLOATING 4-KPI LIVE METRIC STRIP                        */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white rounded-3xl p-2 sm:p-4 shadow-lg border border-slate-200 overflow-hidden">
          {[
            { num: `${totalAllQuestions.toLocaleString("en-IN")}+`, label: "Total Verified Questions", sub: `${totalTopicMcqs.toLocaleString("en-IN")} topic + ${totalPaperMcqs.toLocaleString("en-IN")} PYQ`, color: "text-blue-700" },
            { num: `${totalPapers}`, label: "Active Shift Papers", sub: "Timed CBT + solutions", color: "text-indigo-700" },
            { num: `${totalActiveTopics}+`, label: "Syllabus Chapters", sub: "Maths, Eng, Reason, GK", color: "text-emerald-700" },
            { num: "100% Free", label: "Bilingual Web & App", sub: "Zero login walls", color: "text-amber-700" },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={`px-3 py-3 text-center border-slate-100 ${
                idx % 2 === 0 ? "border-r" : ""
              } ${idx < 2 ? "border-b lg:border-b-0" : ""} ${
                idx < 3 ? "lg:border-r" : "lg:border-r-0"
              }`}
            >
              <div className={`text-lg sm:text-2xl font-black ${stat.color}`}>{stat.num}</div>
              <div className="text-[11px] sm:text-xs font-extrabold text-slate-800 mt-0.5">{stat.label}</div>
              <div className="text-[10px] font-semibold text-slate-400 mt-0.5 line-clamp-1">{stat.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 2.5. OFFICIAL ANDROID APP SHOWCASE (Moved up for immediate visibility) */}
      <MobileAppShowcaseSection release={appRelease} />

      {/* 3. COMPLETE PLATFORM OVERVIEW (8-Card Bento) */}
      <PlatformBentoSection
        totalTopicMcqs={totalTopicMcqs}
        totalPapers={totalPapers}
        totalBlogs={totalBlogs}
        englishCount={englishMcqCount}
      />

      {/* 4. SUBJECT-WISE LIVE QUESTION BANK */}
      <SubjectBankSection subjects={subjectSummaries} />

      {/* 5. DUAL SPOTLIGHT: ENGLISH STUDIO + RESIZER HUB */}
      <DualSpotlightSection />

      {/* 6. LATEST LIVE SHIFT PAPERS */}
      <RecentShiftPapersSection papers={recentPapers} totalPapers={totalPapers} />

      {/* 7. TARGET SSC EXAMINATIONS (CMS-Driven Active + Compact Roadmap) */}
      {homeConfig.targetExamsSection?.enabled !== false && (
        <section className="py-12 md:py-16 px-4 max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-emerald-700">
                <Target className="w-3.5 h-3.5" /> Exam Directory
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                {homeConfig.targetExamsSection?.title || "SSC Target Examinations"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {homeConfig.targetExamsSection?.subtitle ||
                  "Active exams are open for practice. Upcoming exams are added progressively as shift sets are verified."}
              </p>
            </div>
            <Link href="/exams" className="text-xs sm:text-sm font-black text-blue-700 hover:underline inline-flex items-center gap-1 shrink-0">
              <span>View All Syllabi</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Active Exams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeExams.map((exam) => (
              <Link
                key={exam.id}
                href={`/exams/${exam.slug}`}
                className="group rounded-3xl bg-white border-2 border-emerald-200 hover:border-emerald-500 p-6 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Live for Practice
                    </span>
                    <span className="text-[11px] font-black text-slate-400">2026</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-blue-700 transition-colors">
                    {exam.title}
                  </h3>
                  {exam.description && (
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{exam.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-black text-blue-700">
                  <span>Open Subjects &amp; Topics</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>

          {/* Compact Upcoming Roadmap Pills */}
          {homeConfig.targetExamsSection?.showUpcomingRoadmap !== false && visibleUpcoming.length > 0 && (
            <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Upcoming Roadmap ({visibleUpcoming.length} Exams In Preparation)</span>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  {homeConfig.targetExamsSection?.upcomingFooterText || "Curating verified shift questions"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {visibleUpcoming.map((exam) => (
                  <span
                    key={exam.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
                  >
                    <span>{exam.title}</span>
                    <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                      Soon
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 8. LATEST MASTER STUDY NOTES & BLOG GUIDES */}
      {homeBlogs.length > 0 && (
        <section className="py-12 md:py-16 px-4 max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-blue-700">
                <Newspaper className="w-3.5 h-3.5" /> Study Guides &amp; Exam Notes
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Latest Master Notes &amp; Exam Updates
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Golden grammar guides, Biology notes, syllabus breakdowns, and typing test handbooks.
              </p>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-blue-700 hover:underline shrink-0"
            >
              <span>View All Guides ({totalBlogs})</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {homeBlogs.map((b) => {
              let category = "Study Guide";
              let readTime = "5 min read";
              if (b.keywords && typeof b.keywords === "string") {
                try {
                  const meta = JSON.parse(b.keywords);
                  if (meta?.category) category = meta.category;
                  if (meta?.readTime) readTime = meta.readTime;
                } catch {}
              }
              return (
                <Link
                  key={b.id || b.slug}
                  href={`/blog/${b.slug}`}
                  className="group rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
                >
                  <div className="space-y-3">
                    {b.image_url ? (
                      <div className="w-full h-36 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                        <img
                          src={b.image_url}
                          alt={b.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                          <Clock className="w-3 h-3" /> {readTime}
                        </span>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <span className="inline-block rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-[10px] font-black text-blue-700">
                        {category}
                      </span>
                      <h3 className="text-sm sm:text-base font-black text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
                        {b.title}
                      </h3>
                      {b.excerpt && (
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{b.excerpt}</p>
                      )}
                    </div>
                  </div>
                  <span className="pt-3 border-t border-slate-100 inline-flex items-center justify-between text-xs font-black text-blue-700">
                    <span>Read Guide</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 9. WHY SERIOUS ASPIRANTS CHOOSE SSCZONE */}
      <section className="py-12 md:py-16 px-4 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Why Serious Aspirants Practice on SSCZone
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
              Fast, distraction-free, bilingual preparation built around real SSC exam patterns.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-black text-slate-900">{f.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. PROVEN 4-STAGE PREPARATION BLUEPRINT */}
      <PreparationRoadmapSection />

      {/* 12. ACCESSIBLE ZERO-JS FAQ ACCORDION */}
      <section className="bg-white border-t border-slate-200/80 py-14 px-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-black uppercase">
              <Zap className="w-3.5 h-3.5" /> FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <details
                key={faq.q}
                open={idx === 0}
                className="group rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden"
              >
                <summary className="list-none cursor-pointer px-5 py-4 flex items-center justify-between gap-4 text-sm font-black text-slate-900 hover:text-blue-700">
                  <span>{faq.q}</span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180 group-open:text-blue-600" />
                </summary>
                <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 13. BOTTOM CTA BANNER (CMS-Driven) */}
      {homeConfig.ctaBanner?.enabled !== false && (
        <section className="py-12 px-4 max-w-6xl mx-auto">
          <div className="rounded-3xl bg-gradient-to-r from-[#0B1224] via-[#172554] to-[#312E81] p-8 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 max-w-2xl">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                Free Forever · Web &amp; Android App
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {homeConfig.ctaBanner?.title || "Ready to Crack SSC CGL / CHSL 2026?"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200">
                {homeConfig.ctaBanner?.subtitle ||
                  "Start practicing syllabus-wise MCQs, shift papers, daily English & free candidate tools right now."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={homeConfig.ctaBanner?.buttonLink || `/exams/${flagshipExam.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-3 text-xs font-black text-slate-950 transition-colors"
              >
                <span>{homeConfig.ctaBanner?.buttonText || "Start Free Practice"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/download-app"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-xs font-black text-slate-950 transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>Get Android App</span>
              </Link>
              <Link
                href="/current-affairs"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-5 py-3 text-xs sm:text-sm font-black text-white transition-colors"
              >
                <span>Current Affairs</span>
              </Link>
              <Link
                href="/english"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-5 py-3 text-xs font-black text-white transition-colors"
              >
                <span>SSCZone English</span>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
