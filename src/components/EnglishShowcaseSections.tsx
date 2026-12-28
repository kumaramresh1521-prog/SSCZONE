"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Award,
  Zap,
  GraduationCap,
  Layers,
  Target,
  FileText,
  Keyboard,
  TrendingUp,
  Languages,
  CheckCircle2,
  BookmarkCheck,
  Clock,
  Smartphone,
} from "lucide-react";
import { getWordSlug, type VocabWord } from "@/lib/english-studio-data";

interface BentoProps {
  totalQuestions: number;
  topicCount: number;
  blogCount: number;
  onJump: (id: string) => void;
}

export function EnglishBentoGrid({ totalQuestions, topicCount, blogCount, onJump }: BentoProps) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
            Everything You Need for Exam English
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
            One Hub · Website &amp; Android App
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Daily vocabulary, interactive editorials, PYQ quizzes, grammar guides, and full shift tests — zero login barriers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        {/* Large Card 1 */}
        <div className="md:col-span-3 text-left rounded-3xl bg-gradient-to-br from-[#3B28A8] to-[#5B4CE6] text-white p-6 shadow-lg hover:shadow-xl transition-all flex flex-col justify-between gap-5 group">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-black uppercase">
              <Sparkles className="w-3 h-3 text-amber-300" /> Illustrated Flashcards &amp; Quiz
            </span>
            <h3 className="text-xl sm:text-2xl font-black">Daily Vocabulary with Hindi Meaning</h3>
            <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed max-w-md">
              Illustrated word cards, Idioms, One-Word Substitution, Synonyms/Antonyms, 3D flashcards, audio Listen (1x / 0.6x), and saved revision.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/vocab"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors"
            >
              Open Daily Vocab Hub <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => onJump("today-words")}
              className="inline-flex items-center gap-1 text-xs font-black text-indigo-100 hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              Today&apos;s Words ↓
            </button>
          </div>
        </div>

        {/* Large Card 2 */}
        <button
          type="button"
          onClick={() => onJump("editorial-rc")}
          className="md:col-span-3 text-left rounded-3xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between gap-5 cursor-pointer group"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
              <BookOpen className="w-3 h-3" /> Tap-Any-Word Reader
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">Daily Editorial &amp; Comprehension RC</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md">
              Read exam-grade passages on Economy, AI, Environment &amp; Banking. Tap highlighted words for Hindi meanings, toggle Hindi summary, and solve 5 graded MCQs.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-600">
            Start Reading <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </button>

        {/* Small Card 3 */}
        <Link
          href="/practice"
          className="md:col-span-2 rounded-3xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between gap-4 group"
        >
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-base font-black text-slate-900">Topic-Wise PYQ Bank</h3>
            <p className="text-xs text-slate-600">
              {totalQuestions.toLocaleString("en-IN")}+ active questions across {topicCount} SSC English chapters.
            </p>
          </div>
          <span className="text-xs font-black text-emerald-700 inline-flex items-center gap-1">
            Practice Free <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Small Card 4 */}
        <Link
          href="/speed-test"
          className="md:col-span-2 rounded-3xl bg-[#120F2D] text-white p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 group"
        >
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 text-amber-300 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-black">Timed Speed &amp; Daily Quiz</h3>
            <p className="text-xs text-indigo-200">
              25-Q speed test &amp; instant explanations to eliminate silly exam mistakes.
            </p>
          </div>
          <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1">
            Take Quiz <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {/* Small Card 5 */}
        <button
          type="button"
          onClick={() => onJump("grammar-guides")}
          className="md:col-span-2 text-left rounded-3xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-purple-300 transition-all flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-black text-slate-900">Grammar Master Guides</h3>
            <p className="text-xs text-slate-600">
              {blogCount || 16} complete chapter guides including 120 Rules, Voice, Tenses &amp; Prepositions.
            </p>
          </div>
          <span className="text-xs font-black text-purple-700 inline-flex items-center gap-1">
            Read Notes <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
}

const EXAM_CARDS = [
  { name: "SSC CGL 2026", tag: "Tier 1 & Tier 2", pill: "135 Marks T2", href: "/exams/ssc-cgl", accent: "bg-indigo-50 border-indigo-200 text-indigo-700" },
  { name: "SSC CHSL", tag: "10+2 Level", pill: "PYQs Free", href: "/exams/ssc-chsl", accent: "bg-blue-50 border-blue-200 text-blue-700" },
  { name: "SSC CPO (SI)", tag: "Paper 2 Focus", pill: "200 Marks Eng", href: "/practice/ssc-common-error", accent: "bg-emerald-50 border-emerald-200 text-emerald-700" },
  { name: "SSC MTS & Havaldar", tag: "Session 2 Key", pill: "High Weightage", href: "/practice/ssc-synonym", accent: "bg-amber-50 border-amber-200 text-amber-800" },
  { name: "SSC GD Constable", tag: "English / Hindi", pill: "Practice Free", href: "/papers", accent: "bg-rose-50 border-rose-200 text-rose-700" },
  { name: "SSC Stenographer", tag: "100-Mark English", pill: "Cloze + RC", href: "/practice/ssc-cloze-test", accent: "bg-purple-50 border-purple-200 text-purple-700" },
  { name: "Bank (IBPS & SBI)", tag: "PO / Clerk Mains", pill: "Editorial RC", href: "#editorial-rc", accent: "bg-cyan-50 border-cyan-200 text-cyan-800" },
  { name: "UPSC CSAT & Defence", tag: "NDA / CDS / IAS", pill: "Inference RC", href: "#editorial-rc", accent: "bg-slate-100 border-slate-300 text-slate-800" },
];

export function ExamEnglishCards({ onJump }: { onJump: (id: string) => void }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
            Exam English
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
            Prepare for Your Target Exam
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Jump straight into exam-aligned English practice, weightage guides, and real shift papers.
          </p>
        </div>
        <Link href="/exams" className="text-xs font-black text-indigo-600 hover:underline shrink-0">
          All exams →
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {EXAM_CARDS.map((card) => {
          const inner = (
            <>
              <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border inline-block ${card.accent}`}>
                {card.pill}
              </span>
              <h3 className="text-sm sm:text-base font-black text-slate-900 mt-3 group-hover:text-indigo-700">
                {card.name}
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold mt-0.5">{card.tag}</p>
            </>
          );
          if (card.href.startsWith("#")) {
            return (
              <button
                key={card.name}
                type="button"
                onClick={() => onJump(card.href.slice(1))}
                className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all group cursor-pointer"
              >
                {inner}
              </button>
            );
          }
          return (
            <Link
              key={card.name}
              href={card.href}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all group"
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function FreeWordListsGrid({
  vocabCount,
  idiomCount,
  owsCount,
  phrasalCount,
  pairCount,
  ruleCount,
  onOpenList,
}: {
  vocabCount: number;
  idiomCount: number;
  owsCount: number;
  phrasalCount: number;
  pairCount: number;
  ruleCount: number;
  onOpenList: (tab: "idioms" | "ows" | "phrasal" | "pairs" | "rules", sectionId?: string) => void;
}) {
  const tiles = [
    { title: "English–Hindi Dictionary", count: `${vocabCount} A–Z word pages`, icon: BookOpen, color: "bg-indigo-50 text-indigo-700", href: "/english/dictionary" },
    { title: "Daily Vocabulary Hub", count: "Words, Idioms, Flashcards & Quiz", icon: Sparkles, color: "bg-amber-50 text-amber-700", href: "/vocab" },
    { title: "Idioms & Phrases", count: `${idiomCount} curated · 762 PYQs`, icon: Layers, color: "bg-emerald-50 text-emerald-700", action: () => onOpenList("idioms", "reference-lists") },
    { title: "One Word Substitution", count: `${owsCount} roots · 680 PYQs`, icon: Award, color: "bg-purple-50 text-purple-700", action: () => onOpenList("ows", "reference-lists") },
    { title: "Phrasal Verbs", count: `${phrasalCount} core verb families`, icon: Languages, color: "bg-blue-50 text-blue-700", action: () => onOpenList("phrasal", "reference-lists") },
    { title: "Confusing Words", count: `${pairCount} classic SSC pairs`, icon: CheckCircle2, color: "bg-rose-50 text-rose-700", action: () => onOpenList("pairs", "reference-lists") },
    { title: "Grammar Error Traps", count: `${ruleCount} daily rules`, icon: GraduationCap, color: "bg-cyan-50 text-cyan-800", action: () => onOpenList("rules", "reference-lists") },
    { title: "Cloze Test Bank", count: "860 active PYQs", icon: FileText, color: "bg-indigo-50 text-indigo-700", href: "/practice/ssc-cloze-test" },
    { title: "Reading Comprehension", count: "318 active PYQs", icon: BookOpen, color: "bg-emerald-50 text-emerald-700", href: "/practice/ssc-comprehension" },
    { title: "Para Jumbles (PQRS)", count: "68 active PYQs", icon: TrendingUp, color: "bg-amber-50 text-amber-800", href: "/practice/ssc-para-jumble" },
    { title: "Error Spotting Bank", count: "688 active PYQs", icon: Target, color: "bg-rose-50 text-rose-700", href: "/practice/ssc-common-error" },
    { title: "Typing & DEST Practice", count: "2000 key depressions", icon: Keyboard, color: "bg-slate-100 text-slate-800", href: "/typing" },
  ];

  return (
    <section className="space-y-5">
      <div>
        <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
          Free Word Lists
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
          Learn English by Topic
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Every essential exam English list organized cleanly — zero paywalls, instant revision.
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {tiles.map((t) => {
          const Icon = t.icon;
          const body = (
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${t.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-indigo-700 leading-snug">
                  {t.title}
                </div>
                <div className="text-[11px] text-slate-500 font-semibold mt-0.5">{t.count}</div>
              </div>
            </div>
          );
          if (t.href) {
            return (
              <Link
                key={t.title}
                href={t.href}
                className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-indigo-400 hover:shadow-sm transition-all group"
              >
                {body}
              </Link>
            );
          }
          return (
            <button
              key={t.title}
              type="button"
              onClick={t.action}
              className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-indigo-400 hover:shadow-sm transition-all group cursor-pointer"
            >
              {body}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function MostSearchedWordsSection({ words }: { words: VocabWord[] }) {
  const top5 = words.slice(0, 5);
  const rest = words.slice(5, 26);

  return (
    <section id="most-searched" className="scroll-mt-32 space-y-5">
      <div>
        <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
          English–Hindi Dictionary
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
          Most Searched Exam Words This Week
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Click any word to open its full illustrated dictionary page with audio, 3 bilingual sentences, word family &amp; exam tricks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Dark Top 5 */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#120F2D] via-[#1B1646] to-[#2B1A72] text-white p-6 shadow-xl flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Top 5 High-Frequency Words
            </span>
            <h3 className="text-lg font-black">Must-Memorize for 2026 Exams</h3>
          </div>
          <div className="divide-y divide-white/10">
            {top5.map((w, idx) => (
              <Link
                key={w.id}
                href={`/english/dictionary/${w.slug || getWordSlug(w.word)}`}
                className="flex items-center justify-between gap-3 py-3 hover:bg-white/5 px-2 -mx-2 rounded-xl transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-amber-400/20 text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-white group-hover:text-amber-300 truncate">{w.word}</div>
                    <div className="text-[11px] text-indigo-200 truncate">{w.hindiMeaning}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-300 group-hover:text-amber-300 shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        {/* Right Numbered Chips */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-sm font-black text-slate-900">
                More Words Aspirants Revise Daily
              </h3>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                {words.length} Live Dictionary Pages
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {rest.map((w, idx) => (
                <Link
                  key={w.id}
                  href={`/english/dictionary/${w.slug || getWordSlug(w.word)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-400 text-xs font-bold text-slate-800 hover:text-indigo-800 transition-colors"
                >
                  <span className="text-[10px] font-black text-slate-400">{idx + 6}</span>
                  <span>{w.word}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[
                { val: "5 Words/Day", sub: "150 words every month" },
                { val: "1–3–7 Days", sub: "Spaced revision cycle" },
                { val: "Audio + Trick", sub: "Devanagari & Hinglish" },
              ].map((stat) => (
                <div key={stat.val} className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="text-xs font-black text-indigo-700">{stat.val}</div>
                  <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{stat.sub}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-bold text-indigo-950">
                <BookmarkCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>Bookmark words inside any page to build your private revision list — zero account needed.</span>
              </div>
              <Link href="/download-app" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shrink-0">
                <Smartphone className="w-3.5 h-3.5" /> Free App
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DailyHabitTimeline({ onJump }: { onJump: (id: string) => void }) {
  const steps = [
    { time: "5 MIN", title: "Daily Words + Tricks", desc: "Read today's illustrated words, listen to audio pronunciation, and save tough words.", id: "today-words" },
    { time: "5 MIN", title: "Editorial & RC Passage", desc: "Tap highlighted words for Hindi meaning, read the passage, and answer 5 graded MCQs.", id: "editorial-rc" },
    { time: "5 MIN", title: "5-Q Live PYQ Quiz", desc: "Test mixed Synonyms, Antonyms, Idioms, OWS & Grammar traps with instant explanations.", id: "live-quiz" },
  ];

  return (
    <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
          Your Daily Routine
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
          The 15-Minute English Habit That Sticks
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Short daily consistency beats weekend cramming for SSC CGL, CHSL, Bank &amp; UPSC English.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {steps.map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onJump(s.id)}
            className="text-left rounded-2xl bg-[#F6F7FB] hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 p-5 space-y-2 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">
                {i + 1}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-100">
                <Clock className="w-3 h-3" /> {s.time}
              </span>
            </div>
            <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-700">{s.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
