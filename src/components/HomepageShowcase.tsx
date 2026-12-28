import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Calendar,
  CheckSquare,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Layers,
  Newspaper,
  Sparkles,
  Target,
  Trophy,
  Wrench,
  Zap,
  ShieldCheck,
  Volume2,
  Sliders,
} from "lucide-react";
import { getPaperSlug } from "@/lib/paper-slugs";

export interface HomeSubjectSummary {
  id: number;
  title: string;
  slug: string;
  topicCount: number;
  questionCount: number;
  topTopics: Array<{ title: string; slug: string; count: number }>;
}

export interface HomePaperPreview {
  id: number;
  title: string;
  year: number;
  total_questions: number;
  duration_minutes: number;
}

export function PlatformBentoSection({
  totalTopicMcqs,
  totalPapers,
  totalBlogs,
  englishCount,
}: {
  totalTopicMcqs: number;
  totalPapers: number;
  totalBlogs: number;
  englishCount: number;
}) {
  const tiles = [
    {
      title: "PYQ Shift Papers",
      stat: `${totalPapers} Active Papers`,
      desc: "Attempt real SSC CGL shift papers (2023–2026) with countdown timer, palette & instant negative marking.",
      href: "/papers?exam=cgl",
      icon: FileSpreadsheet,
      accent: "bg-blue-50 text-blue-700 border-blue-200",
      badge: "2026 LIVE",
      badgeCls: "bg-amber-400 text-slate-950",
    },
    {
      title: "Topic-Wise Question Bank",
      stat: `${totalTopicMcqs.toLocaleString("en-IN")}+ MCQs`,
      desc: "Chapter-by-chapter Maths, English, Reasoning & GK practice with verified step-by-step bilingual solutions.",
      href: "/exams/ssc-cgl",
      icon: Target,
      accent: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    {
      title: "SSCZone English",
      stat: `${englishCount.toLocaleString("en-IN")}+ Qs · Vocab & RC`,
      desc: "Illustrated daily vocabulary with Hindi meaning, audio, Hinglish tricks, Tap-Any-Word Editorial RC & dictionary.",
      href: "/english",
      icon: Languages,
      accent: "bg-purple-50 text-purple-700 border-purple-200",
      badge: "NEW",
      badgeCls: "bg-indigo-600 text-white",
    },
    {
      title: "Photo & Signature Resizer",
      stat: "11 Exams + Custom KB",
      desc: "Browser-private resizer for India Post GDS, SSC, RRB (30–49 KB), UPSC, IBPS, NEET 4×6, JEE & custom sizes.",
      href: "/toolkit/resizer",
      icon: ImageIcon,
      accent: "bg-teal-50 text-teal-700 border-teal-200",
      badge: "ZERO UPLOAD",
      badgeCls: "bg-emerald-600 text-white",
    },
    {
      title: "Typing Test Practice",
      stat: "2000 Key Depressions",
      desc: "15-minute DEST/CHSL keyboard interface with live WPM, accuracy, backspace toggle & error breakdown.",
      href: "/typing",
      icon: Keyboard,
      accent: "bg-amber-50 text-amber-800 border-amber-200",
    },
    {
      title: "Daily Free Quiz & Speed Test",
      stat: "25 Qs / 15 Min Tests",
      desc: "Build daily consistency with rapid-fire timed quizzes and instant explanations across every subject.",
      href: "/daily-quiz",
      icon: Zap,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      title: "Master Syllabus Tracker",
      stat: "3-Pillar Checklist",
      desc: "Track Theory, 50+ PYQs & 3x Revisions chapter by chapter with personal scratchpads & printable sheets.",
      href: "/syllabus",
      icon: CheckSquare,
      accent: "bg-rose-50 text-rose-700 border-rose-200",
    },
    {
      title: "Study Notes, Books & Guides",
      stat: `${totalBlogs} Master Guides`,
      desc: "Golden grammar rules, Science & Static GK notes, exam syllabus breakdowns, and recommended book lists.",
      href: "/notes",
      icon: BookOpen,
      accent: "bg-cyan-50 text-cyan-800 border-cyan-200",
    },
  ];

  return (
    <section className="py-12 md:py-16 px-4 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-blue-700">
            <Layers className="w-3.5 h-3.5" /> Everything Inside SSCZone
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
            One Free Platform for Complete Exam Prep
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            From daily vocabulary and chapter MCQs to real shift papers, typing practice, and form-ready photo resizing — explore everything right from here.
          </p>
        </div>
        <Link
          href="/toolkit"
          className="text-xs sm:text-sm font-black text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 shrink-0"
        >
          <span>All Tools</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#0B1224] via-[#13254B] to-[#1D4ED8] text-white p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                <Newspaper className="w-3 h-3" /> Daily Updated
              </span>
              <span className="text-[11px] font-bold text-blue-100">SSC · Railways · State</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight">Daily Current Affairs &amp; Quiz</h3>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
              Exam-focused bilingual news summaries, Static GK facts, source story links &amp; daily practice quizzes with explanations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/15">
            <Link
              href="/current-affairs"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors"
            >
              <span>Read Daily Feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/current-affairs?tab=quiz"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              <span>Attempt CA Quiz</span>
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#2E1A72] via-[#3B28A8] to-[#5B4CE6] text-white p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> New Workspace
              </span>
              <span className="text-[11px] font-bold text-indigo-100">Web &amp; Android App</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight">Daily Vocabulary &amp; Flashcards</h3>
            <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
              Illustrated words, Idioms, One-Word Substitution, Synonyms/Antonyms, interactive 3D flashcards, quiz &amp; saved revision list.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/15">
            <Link
              href="/vocab"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 text-xs font-black transition-colors"
            >
              <span>Open Daily Vocab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/english"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              <span>English Studio</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.title}
              href={t.href}
              className="group rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${t.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {t.badge && (
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide ${t.badgeCls}`}>
                      {t.badge}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm sm:text-[15px] font-black text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                    {t.title}
                  </h3>
                  <div className="text-[11px] font-extrabold text-blue-700 mt-0.5">{t.stat}</div>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{t.desc}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-black text-slate-900 group-hover:text-blue-700 pt-2 border-t border-slate-100">
                Open Now <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const SUBJECT_STYLES: Record<
  string,
  { label: string; desc: string; border: string; badge: string; bar: string; extraLink?: { label: string; href: string } }
> = {
  mathematics: {
    label: "Quantitative Aptitude",
    desc: "Arithmetic, Algebra, Geometry, Trigonometry, Mensuration & DI with step-by-step solutions.",
    border: "hover:border-blue-400",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    bar: "bg-blue-600",
  },
  english: {
    label: "English Language & RC",
    desc: "Cloze Test, Comprehension, Synonyms, Antonyms, Idioms, OWS, Voice, Narration & Error Spotting.",
    border: "hover:border-indigo-400",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    bar: "bg-indigo-600",
    extraLink: { label: "English", href: "/english" },
  },
  "reasoning-": {
    label: "General Intelligence & Reasoning",
    desc: "Analogy, Coding–Decoding, Series, Blood Relations, Paper Folding & Non-Verbal PYQs.",
    border: "hover:border-amber-400",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    bar: "bg-amber-500",
  },
  "general-knowledge": {
    label: "General Awareness & Science",
    desc: "Static GK, Physics, Chemistry, Biology, Geography, Indian Polity, History & Economy MCQs.",
    border: "hover:border-emerald-400",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bar: "bg-emerald-600",
  },
};

export function SubjectBankSection({ subjects }: { subjects: HomeSubjectSummary[] }) {
  if (!subjects || subjects.length === 0) return null;

  return (
    <section className="py-12 md:py-16 px-4 bg-white border-y border-slate-200/80">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-indigo-700">
              <BrainCircuit className="w-3.5 h-3.5" /> Live Subject Question Bank
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              Explore Topic-Wise Practice by Subject
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Jump directly into the highest-weightage chapters — every count updates live from SSCZone&apos;s question bank.
            </p>
          </div>
          <Link
            href="/practice"
            className="text-xs sm:text-sm font-black text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 shrink-0"
          >
            <span>Browse All Chapters</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {subjects.map((sub) => {
            const key = sub.slug.toLowerCase();
            const meta = SUBJECT_STYLES[key] || {
              label: sub.title.trim(),
              desc: "Syllabus-mapped chapter practice with detailed bilingual explanations.",
              border: "hover:border-blue-400",
              badge: "bg-slate-100 text-slate-700 border-slate-200",
              bar: "bg-blue-600",
            };

            return (
              <div
                key={sub.id}
                className={`rounded-3xl bg-slate-50/70 border border-slate-200 ${meta.border} p-6 transition-all flex flex-col justify-between gap-5 shadow-2xs hover:shadow-md`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black border ${meta.badge}`}>
                        {sub.topicCount} Syllabus Chapters
                      </span>
                      <h3 className="text-xl font-black text-slate-900 mt-2">{meta.label}</h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-2xl font-black text-slate-900">
                        {sub.questionCount.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Active MCQs</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{meta.desc}</p>

                  {sub.topTopics.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {sub.topTopics.map((t) => (
                        <Link
                          key={t.slug}
                          href={`/practice/${t.slug}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-[11px] font-bold text-slate-800 hover:text-blue-800 transition-colors"
                        >
                          <span>{t.title}</span>
                          {t.count > 0 && (
                            <span className="text-[10px] font-black text-slate-400">{t.count}</span>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80">
                  <div className="w-28 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${Math.min(100, Math.max(25, Math.round((sub.questionCount / 7500) * 100)))}%` }} />
                  </div>
                  <div className="flex items-center gap-3">
                    {meta.extraLink && (
                      <Link
                        href={meta.extraLink.href}
                        className="text-xs font-black text-indigo-700 hover:underline inline-flex items-center gap-1"
                      >
                        {meta.extraLink.label}
                      </Link>
                    )}
                    <Link
                      href="/exams/ssc-cgl"
                      className="text-xs font-black text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
                    >
                      Start Practice <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function DualSpotlightSection() {
  const exams = [
    "India Post GDS",
    "SSC CGL/CHSL",
    "RRB 30–49 KB",
    "UPSC Triple Sig",
    "IBPS & SBI",
    "NEET 4×6",
    "JEE Main",
    "Custom KB",
  ];

  return (
    <section className="py-12 md:py-16 px-4 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: SSCZone English Studio Spotlight */}
        <div className="rounded-3xl bg-gradient-to-br from-[#1E1352] via-[#2F1F87] to-[#4338CA] text-white p-6 sm:p-7 shadow-xl flex flex-col justify-between gap-6 overflow-hidden relative">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Daily English
              </span>
              <span className="text-[11px] font-bold text-indigo-200">Daily Vocab · Editorial · RC</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-7 space-y-2">
                <h2 className="text-2xl font-black tracking-tight">
                  SSCZone English
                </h2>
                <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  Daily words with Hindi meaning, audio Listen, Hinglish memory tricks, Tap-Any-Word Editorial RC passages, Idioms, OWS &amp; dedicated Dictionary pages.
                </p>
              </div>
              <div className="sm:col-span-5 rounded-2xl overflow-hidden border border-white/20 bg-white/10 shadow-lg">
                <div className="aspect-video overflow-hidden">
                  <img
                    src="/images/english/abate.jpg"
                    alt="Daily vocabulary flashcard preview for Abate"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2.5 bg-white text-slate-900 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">Abate · अबेट</div>
                    <div className="text-[10px] font-bold text-indigo-700 truncate">कम होना, शांत पड़ना</div>
                  </div>
                  <Volume2 className="w-4 h-4 text-indigo-600 shrink-0" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              {["Tap-Any-Word RC", "Hinglish Tricks", "26+ Dictionary Words", "Live 5-Q PYQ Quiz"].map((pill) => (
                <span key={pill} className="px-3 py-1 rounded-full bg-white/10 border border-white/20">
                  {pill}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/15">
            <Link
              href="/english"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors"
            >
              <span>Open English</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/vocab"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 text-xs font-black transition-colors"
            >
              <span>Daily Vocab</span>
            </Link>
            <Link
              href="/english/dictionary"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              <span>View Dictionary</span>
            </Link>
          </div>
        </div>

        {/* Right: Free Candidate Utilities & All-Exam Resizer Spotlight */}
        <div className="rounded-3xl bg-gradient-to-br from-[#0F2942] via-[#0F3D56] to-[#0D6E6E] text-white p-6 sm:p-7 shadow-xl flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Browser Private
              </span>
              <span className="text-[11px] font-bold text-teal-100">Zero Server Upload</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black tracking-tight">
                All Govt Exam Photo &amp; Signature Resizer
              </h2>
              <p className="text-xs sm:text-sm text-teal-50/90 leading-relaxed">
                Exact KB slider, Clean White Ink Boost, Name &amp; Date strip, and dedicated official specification pages for 11 competitive exams — free &amp; watermark-free.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {exams.map((ex) => (
                <span
                  key={ex}
                  className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-[11px] font-bold text-white"
                >
                  {ex}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center pt-1">
              <Link href="/toolkit/age-calculator" className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-2.5 transition-colors">
                <Calendar className="w-4 h-4 mx-auto text-amber-300 mb-1" />
                <div className="text-[11px] font-black">Age Calc</div>
              </Link>
              <Link href="/toolkit/rank-predictor" className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-2.5 transition-colors">
                <Trophy className="w-4 h-4 mx-auto text-amber-300 mb-1" />
                <div className="text-[11px] font-black">Rank Calc</div>
              </Link>
              <Link href="/toolkit/resizer/custom" className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-2.5 transition-colors">
                <Sliders className="w-4 h-4 mx-auto text-amber-300 mb-1" />
                <div className="text-[11px] font-black">Custom KB</div>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/15">
            <Link
              href="/toolkit/resizer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-teal-50 text-xs font-black transition-colors"
            >
              <span>Open Resizer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/toolkit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>All Candidate Tools</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RecentShiftPapersSection({
  papers,
  totalPapers,
}: {
  papers: HomePaperPreview[];
  totalPapers: number;
}) {
  if (!papers || papers.length === 0) return null;

  return (
    <section className="py-12 md:py-16 px-4 bg-slate-100/70 border-y border-slate-200/80">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-blue-700">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Latest Live CBT Papers
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              Recent SSC CGL Shift Papers ({totalPapers} Available)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Launch any full-length 100-question shift directly in timed exam mode with bilingual solutions.
            </p>
          </div>
          <Link
            href="/papers?exam=cgl"
            className="text-xs sm:text-sm font-black text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 shrink-0"
          >
            <span>View All {totalPapers} Papers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {papers.map((p) => (
            <Link
              key={p.id}
              href={`/take-test/${getPaperSlug(p)}`}
              className="group rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-black">
                    {p.year} PYQ
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Clock className="w-3 h-3" /> {p.duration_minutes || 60} min
                  </span>
                </div>
                <h3 className="text-sm font-black text-slate-900 group-hover:text-blue-700 leading-snug">
                  {p.title}
                </h3>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-black">
                <span className="text-slate-600">{p.total_questions || 100} Questions · Bilingual</span>
                <span className="text-blue-700 inline-flex items-center gap-1">
                  Start <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
