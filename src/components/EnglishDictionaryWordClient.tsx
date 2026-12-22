"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Volume2,
  Bookmark,
  BookmarkCheck,
  Share2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  BookOpen,
  Check,
  Award,
  Layers,
  GraduationCap,
} from "lucide-react";
import { getWordSlug, type BilingualSentence, type VocabWord } from "@/lib/english-studio-data";

interface EnrichedWord extends VocabWord {
  slug: string;
  examplesBilingual: BilingualSentence[];
  usageNote: string;
  wordFamily: string[];
}

interface Props {
  word: EnrichedWord;
  prevWord?: { slug: string; word: string } | null;
  nextWord?: { slug: string; word: string } | null;
  relatedWords?: Array<{ slug: string; word: string; hindiMeaning: string; pos?: string }>;
  linkedSlugs?: string[];
}

const STORAGE_KEY = "ssczone_english_saved_v1";

export default function EnglishDictionaryWordClient({
  word,
  prevWord,
  nextWord,
  relatedWords = [],
  linkedSlugs = [],
}: Props) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          setSaved(list.some((s: { id?: string }) => s.id === word.id));
        }
      }
    } catch {}
  }, [word.id]);

  const toggleSave = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      let next;
      if (saved) {
        next = arr.filter((s: { id?: string }) => s.id !== word.id);
        setSaved(false);
      } else {
        next = [
          {
            id: word.id,
            label: word.word,
            hindi: word.hindiMeaning,
            kind: "Word",
            detail: word.definition,
            savedAt: new Date().toISOString().slice(0, 10),
            mastered: false,
          },
          ...arr,
        ];
        setSaved(true);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const speak = (text: string, slow = false) => {
    if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = slow ? 0.62 : 0.92;
      window.speechSynthesis.speak(u);
    } catch {}
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      globalThis.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const linkedSlugSet = new Set(linkedSlugs);

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-slate-900 pb-20 font-sans">
      {/* Top Indigo Banner */}
      <div className="bg-gradient-to-br from-[#2B1674] via-[#3E27B7] to-[#4F46E5] text-white py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <nav className="flex items-center gap-2 text-xs font-bold text-indigo-200 mb-4 flex-wrap">
            <Link href="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/english" className="hover:text-white">English Studio</Link>
            <span>/</span>
            <Link href="/english/dictionary" className="hover:text-white">Dictionary</Link>
            <span>/</span>
            <span className="text-white">{word.word}</span>
          </nav>

          <Link
            href="/english#today-words"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to English Studio
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-black uppercase tracking-wider">
                  {word.pos}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-[10px] font-black">
                  Asked in: {word.examTag}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight">{word.word}</h1>
              <p className="text-sm sm:text-base text-indigo-100 mt-1 font-semibold">
                {word.pronunciationHi} · <span className="font-mono text-indigo-200">{word.ipa}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => speak(word.word, false)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Listen
              </button>
              <button
                type="button"
                onClick={() => speak(word.word, true)}
                className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-black cursor-pointer"
              >
                0.6x Slow
              </button>
              <button
                type="button"
                onClick={toggleSave}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-black cursor-pointer ${
                  saved
                    ? "bg-emerald-500 border-emerald-400 text-white"
                    : "bg-white/10 hover:bg-white/20 border-white/25 text-white"
                }`}
              >
                {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                <span>{saved ? "Saved" : "Save"}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-black cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
                <span>{copied ? "Copied" : "Share"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols */}
          <div className="lg:col-span-8 space-y-6">
            {/* Illustration Banner */}
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-lg">
              {word.imageUrl ? (
                <div className="aspect-video w-full overflow-hidden bg-indigo-50">
                  <img
                    src={word.imageUrl}
                    alt={`${word.word} vocabulary illustration`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-[16/7] w-full bg-gradient-to-br from-indigo-100 via-purple-50 to-amber-50 flex flex-col items-center justify-center p-6 text-center">
                  <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600">
                    English–Hindi Flashcard
                  </span>
                  <div className="text-4xl sm:text-5xl font-black text-slate-900 mt-1">{word.word}</div>
                  <div className="text-lg font-bold text-indigo-700 mt-1">{word.hindiMeaning}</div>
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-4 space-y-1">
                  <div className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                    Hindi Meaning (हिंदी अर्थ)
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-indigo-950">{word.hindiMeaning}</div>
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 mb-1">
                    English Definition
                  </h2>
                  <p className="text-base text-slate-800 font-semibold leading-relaxed">{word.definition}</p>
                </div>

                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
                  <div className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Hinglish Memory Trick
                  </div>
                  <p className="text-sm text-amber-950 font-semibold leading-relaxed">{word.hinglishTrick}</p>
                </div>
              </div>
            </div>

            {/* 3 Bilingual Example Sentences */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                    Usage in Context
                  </span>
                  <h2 className="text-xl font-black text-slate-900">
                    Example Sentences (English + Hindi)
                  </h2>
                </div>
              </div>
              <div className="space-y-3">
                {word.examplesBilingual.map((ex, i) => (
                  <div key={i} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-slate-900 leading-relaxed">
                        <span className="text-indigo-600 mr-1.5">{i + 1}.</span>
                        {ex.en}
                      </p>
                      <button
                        type="button"
                        onClick={() => speak(ex.en, false)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-indigo-600 hover:border-indigo-400 shrink-0 cursor-pointer"
                        title="Listen sentence"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium pl-4">{ex.hi}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* How to Use + Word Family */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-2">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-600" /> How to Use in Exams
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{word.usageNote}</p>
              </div>
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" /> Word Family / Derivatives
                </h2>
                <div className="flex flex-wrap gap-2">
                  {word.wordFamily.map((wf) => (
                    <span key={wf} className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-100 text-xs font-bold">
                      {wf}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 cols */}
          <div className="lg:col-span-4 space-y-4">
            {/* Synonyms & Antonyms */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div>
                <h2 className="text-xs font-black uppercase tracking-wider text-emerald-700 mb-2">
                  Synonyms (समानार्थी)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {word.synonyms.map((s) => {
                    const candidate = getWordSlug(s);
                    const hasPage = linkedSlugSet.has(candidate);
                    return hasPage ? (
                      <Link
                        key={s}
                        href={`/english/dictionary/${candidate}`}
                        className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                      >
                        ≈ {s}
                      </Link>
                    ) : (
                      <span
                        key={s}
                        className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold"
                      >
                        ≈ {s}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <h2 className="text-xs font-black uppercase tracking-wider text-rose-700 mb-2">
                  Antonyms (विलोम)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {word.antonyms.map((a) => {
                    const candidate = getWordSlug(a);
                    const hasPage = linkedSlugSet.has(candidate);
                    return hasPage ? (
                      <Link
                        key={a}
                        href={`/english/dictionary/${candidate}`}
                        className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold"
                      >
                        ≠ {a}
                      </Link>
                    ) : (
                      <span
                        key={a}
                        className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold"
                      >
                        ≠ {a}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Spaced Revision CTA */}
            <div className="rounded-3xl bg-[#120F2D] text-white p-5 space-y-3 shadow-lg">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" /> Asked in Exam Practice
              </div>
              <p className="text-xs text-indigo-200 leading-relaxed">
                Practice <b>{word.examTag}</b> synonym &amp; antonym PYQs inside SSCZone&apos;s live question bank. Saved words follow a <b>Day 1 · 3 · 7</b> revision habit.
              </p>
              <div className="space-y-2">
                <Link
                  href="/practice/ssc-synonym"
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                >
                  Practice 765+ Synonyms <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/practice/ssc-antonym"
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5"
                >
                  Practice 738+ Antonyms
                </Link>
              </div>
            </div>

            {/* More Dictionary Words */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" /> Related Words
                </h2>
                <Link
                  href="/english/dictionary"
                  className="text-[11px] font-black text-indigo-700 hover:underline"
                >
                  A–Z Hub →
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {relatedWords.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/english/dictionary/${item.slug}`}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-400 transition-colors"
                  >
                    {item.word}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Prev / Next Navigation */}
        <div className="flex items-center justify-between gap-4 pt-4">
          {prevWord ? (
            <Link
              href={`/english/dictionary/${prevWord.slug}`}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 text-xs font-black text-slate-800 shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-indigo-600" />
              <span>{prevWord.word}</span>
            </Link>
          ) : (
            <span />
          )}
          {nextWord ? (
            <Link
              href={`/english/dictionary/${nextWord.slug}`}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 text-xs font-black text-slate-800 shadow-xs"
            >
              <span>{nextWord.word}</span>
              <ArrowRight className="w-4 h-4 text-indigo-600" />
            </Link>
          ) : (
            <span />
          )}
        </div>
      </div>
    </div>
  );
}
