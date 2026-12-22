"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type { DictionaryWordRecord } from "@/lib/english-cf-client";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CATEGORIES = [
  { key: "all", label: "All Words" },
  { key: "daily", label: "Daily Vocab" },
  { key: "editorial", label: "Editorial" },
  { key: "pyq", label: "PYQ Repeat" },
  { key: "root", label: "Root Words" },
  { key: "ows", label: "OWS" },
  { key: "idiom", label: "Idioms" },
];

interface Props {
  initialItems: DictionaryWordRecord[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialLetter: string;
  initialCategory: string;
  initialQuery: string;
  initialLetterCounts: Record<string, number>;
}

export default function EnglishDictionaryHubClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialLetter,
  initialCategory,
  initialQuery,
  initialLetterCounts,
}: Props) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [letter, setLetter] = useState(initialLetter || "ALL");
  const [category, setCategory] = useState(initialCategory || "all");
  const [queryInput, setQueryInput] = useState(initialQuery || "");
  const [appliedQuery, setAppliedQuery] = useState(initialQuery || "");
  const [letterCounts, setLetterCounts] = useState(initialLetterCounts);
  const [loading, setLoading] = useState(false);

  const totalAllLetters = Object.values(letterCounts).reduce((a, b) => a + b, 0) || total;

  async function fetchList(next: {
    letter: string;
    category: string;
    q: string;
    page: number;
  }) {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (next.letter && next.letter !== "ALL") qs.set("letter", next.letter);
      if (next.category && next.category !== "all") qs.set("category", next.category);
      if (next.q.trim()) qs.set("q", next.q.trim());
      qs.set("page", String(next.page));
      qs.set("limit", "48");

      const res = await fetch(`/api/english-dictionary?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && data?.ok) {
        setItems(data.items || []);
        setTotal(Number(data.total || 0));
        setPage(Number(data.page || 1));
        setTotalPages(Number(data.totalPages || 1));
        if (data.letterCounts) setLetterCounts(data.letterCounts);
      }

      if (typeof window !== "undefined") {
        const urlQs = new URLSearchParams();
        if (next.letter && next.letter !== "ALL") urlQs.set("letter", next.letter);
        if (next.category && next.category !== "all") urlQs.set("category", next.category);
        if (next.q.trim()) urlQs.set("q", next.q.trim());
        if (next.page > 1) urlQs.set("page", String(next.page));
        const suffix = urlQs.toString() ? `?${urlQs.toString()}` : "";
        window.history.replaceState(null, "", `/english/dictionary${suffix}`);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === appliedQuery) return;
    const t = globalThis.setTimeout(() => {
      setAppliedQuery(trimmed);
      setPage(1);
      fetchList({ letter, category, q: trimmed, page: 1 });
    }, 300);
    return () => globalThis.clearTimeout(t);
  }, [queryInput]);

  const speak = (text: string) => {
    if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 pb-20 font-sans">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#120F2D] via-[#261B68] to-[#3B2FA3] text-white py-10 px-4">
        <div className="max-w-6xl mx-auto space-y-5">
          <nav className="flex items-center gap-2 text-xs font-bold text-indigo-200 flex-wrap">
            <Link href="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/english" className="hover:text-white">English Studio</Link>
            <span>/</span>
            <span className="text-white">A–Z Dictionary</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Powered by Cloudflare D1 Edge Index
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                SSCZone English–Hindi A–Z Dictionary
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                Search exam-focused words by spelling, Hindi meaning, or synonym. Every page includes Devanagari pronunciation, Hinglish trick, bilingual sentences, and PYQ cross-links.
              </p>
            </div>
            <Link
              href="/english"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-black shrink-0 self-start md:self-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to English Studio
            </Link>
          </div>

          {/* Search Input */}
          <div className="max-w-2xl flex items-center bg-white rounded-full p-1.5 pl-4 shadow-xl">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search any English word, Hindi meaning, or synonym..."
              className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => setQueryInput("")}
                className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* A-Z Letter Ribbon */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">
              Browse Alphabetically ({totalAllLetters.toLocaleString("en-IN")} Published Words)
            </span>
            <span className="text-xs font-bold text-indigo-700">
              Showing {total.toLocaleString("en-IN")} matches
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLetter("ALL");
                setPage(1);
                fetchList({ letter: "ALL", category, q: appliedQuery, page: 1 });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-black border transition-colors cursor-pointer ${
                letter === "ALL"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-400"
              }`}
            >
              ALL
            </button>
            {ALPHABET.map((ch) => {
              const count = letterCounts[ch] || 0;
              const active = letter === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setLetter(ch);
                    setPage(1);
                    fetchList({ letter: ch, category, q: appliedQuery, page: 1 });
                  }}
                  className={`min-w-[36px] px-2 py-1.5 rounded-lg text-xs font-black border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                    active
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : count > 0
                      ? "bg-white text-slate-900 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50"
                      : "bg-slate-50 text-slate-300 border-slate-100"
                  }`}
                >
                  <span>{ch}</span>
                  {count > 0 && (
                    <span className={`text-[9px] font-bold ${active ? "text-indigo-100" : "text-slate-400"}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setCategory(cat.key);
                  setPage(1);
                  fetchList({ letter, category: cat.key, q: appliedQuery, page: 1 });
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  category === cat.key
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-lg font-black text-slate-800">No dictionary words matched</h2>
            <p className="text-xs text-slate-500">
              Try another letter, category, or clear your search filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setLetter("ALL");
                setCategory("all");
                setQueryInput("");
                setAppliedQuery("");
                setPage(1);
                fetchList({ letter: "ALL", category: "all", q: "", page: 1 });
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((w) => (
              <div
                key={w.slug}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/english/dictionary/${w.slug}`}
                        className="text-lg font-black text-slate-900 group-hover:text-indigo-700 truncate block"
                      >
                        {w.word}
                      </Link>
                      <div className="text-[11px] font-bold text-slate-500">
                        {w.pos} {w.pronunciationHi ? `· ${w.pronunciationHi}` : ""} {w.ipa ? `· ${w.ipa}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(w.word)}
                      className="p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 shrink-0 cursor-pointer"
                      aria-label={`Pronounce ${w.word}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 px-3 py-2 text-xs font-black text-amber-950">
                    {w.hindiMeaning}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {w.definition}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <span className="font-bold text-slate-500 truncate">{w.examTag}</span>
                  <Link
                    href={`/english/dictionary/${w.slug}`}
                    className="font-black text-indigo-700 inline-flex items-center gap-1 shrink-0 hover:underline"
                  >
                    Full Page <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => {
                const nextPage = Math.max(1, page - 1);
                setPage(nextPage);
                fetchList({ letter, category, q: appliedQuery, page: nextPage });
              }}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <span className="text-xs font-bold text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => {
                const nextPage = Math.min(totalPages, page + 1);
                setPage(nextPage);
                fetchList({ letter, category, q: appliedQuery, page: nextPage });
              }}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 disabled:opacity-40 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              Next <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
