"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  X,
  BookOpen,
  FileText,
  Languages,
  Newspaper,
  HelpCircle,
  Zap,
  Wrench,
  GraduationCap,
  Target,
  ArrowRight,
  Loader2,
  Sparkles,
  BookMarked,
} from "lucide-react";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";

type SearchKind =
  | "all"
  | "dictionary"
  | "vocab"
  | "paper"
  | "topic"
  | "exam"
  | "question"
  | "note"
  | "ca"
  | "blog"
  | "quiz"
  | "book"
  | "tool"
  | "shortcut";

interface SearchResultItem {
  id: string;
  kind: Exclude<SearchKind, "all">;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  score: number;
}

const POPULAR_QUERIES = [
  "Abate",
  "Percentage",
  "SSC CGL 2024",
  "Idioms",
  "Current Affairs",
  "Altruist",
  "Polity",
  "Rank Predictor",
  "Grammar",
  "Cloze Test",
];

const CATEGORY_META: Array<{ id: SearchKind; label: string }> = [
  { id: "all", label: "All" },
  { id: "dictionary", label: "Dictionary" },
  { id: "vocab", label: "Vocab & Lists" },
  { id: "paper", label: "PYQ Papers" },
  { id: "topic", label: "Topic Banks" },
  { id: "exam", label: "Exams" },
  { id: "question", label: "Questions" },
  { id: "blog", label: "Guides & RC" },
  { id: "note", label: "Notes" },
  { id: "ca", label: "Current Affairs" },
  { id: "quiz", label: "Daily Quiz" },
  { id: "book", label: "Books" },
  { id: "tool", label: "Tools" },
  { id: "shortcut", label: "Hubs" },
];

function getKindStyle(kind: Exclude<SearchKind, "all">) {
  switch (kind) {
    case "dictionary":
      return { badge: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: BookOpen, iconCls: "text-indigo-600 bg-indigo-50" };
    case "vocab":
      return { badge: "bg-purple-100 text-purple-800 border-purple-200", icon: Languages, iconCls: "text-purple-600 bg-purple-50" };
    case "paper":
      return { badge: "bg-blue-100 text-blue-800 border-blue-200", icon: FileText, iconCls: "text-blue-600 bg-blue-50" };
    case "topic":
      return { badge: "bg-cyan-100 text-cyan-800 border-cyan-200", icon: Target, iconCls: "text-cyan-700 bg-cyan-50" };
    case "exam":
      return { badge: "bg-slate-200 text-slate-800 border-slate-300", icon: Target, iconCls: "text-slate-700 bg-slate-100" };
    case "question":
      return { badge: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: HelpCircle, iconCls: "text-emerald-700 bg-emerald-50" };
    case "blog":
      return { badge: "bg-violet-100 text-violet-800 border-violet-200", icon: GraduationCap, iconCls: "text-violet-700 bg-violet-50" };
    case "note":
      return { badge: "bg-sky-100 text-sky-800 border-sky-200", icon: BookOpen, iconCls: "text-sky-700 bg-sky-50" };
    case "ca":
      return { badge: "bg-teal-100 text-teal-800 border-teal-200", icon: Newspaper, iconCls: "text-teal-700 bg-teal-50" };
    case "quiz":
      return { badge: "bg-rose-100 text-rose-800 border-rose-200", icon: Zap, iconCls: "text-rose-600 bg-rose-50" };
    case "book":
      return { badge: "bg-orange-100 text-orange-800 border-orange-200", icon: BookMarked, iconCls: "text-orange-600 bg-orange-50" };
    case "tool":
      return { badge: "bg-amber-100 text-amber-900 border-amber-200", icon: Wrench, iconCls: "text-amber-700 bg-amber-50" };
    default:
      return { badge: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: Sparkles, iconCls: "text-indigo-600 bg-indigo-50" };
  }
}

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialType = (searchParams.get("type") || "all").toLowerCase() as SearchKind;

  const [input, setInput] = useState(initialQ);
  const [activeQuery, setActiveQuery] = useState(initialQ);
  const [activeType, setActiveType] = useState<SearchKind>(
    CATEGORY_META.some((c) => c.id === initialType) ? initialType : "all"
  );
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({ all: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (q: string, type: SearchKind) => {
    const clean = q.trim();
    if (!clean) {
      setResults([]);
      setCounts({ all: 0 });
      setLoading(false);
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(clean)}&type=${encodeURIComponent(type)}&limit=60`,
        { signal: ctrl.signal, cache: "no-store" }
      );
      if (!res.ok) throw new Error("Search request failed");
      const data = await res.json();
      setResults(Array.isArray(data?.results) ? data.results : []);
      setCounts(data?.counts || { all: 0 });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setError("Could not load search results. Please try again.");
      setResults([]);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  // Sync URL back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const qp = getUrlSearchParam("q");
      const tp = (getUrlSearchParam("type") || "all").toLowerCase() as SearchKind;
      const validType = CATEGORY_META.some((c) => c.id === tp) ? tp : "all";
      setInput(qp);
      setActiveQuery(qp);
      setActiveType(validType);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Run query whenever activeQuery or activeType changes
  useEffect(() => {
    void runSearch(activeQuery, activeType);
  }, [activeQuery, activeType, runSearch]);

  // Debounce live typing
  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed === activeQuery.trim()) return;
    const t = window.setTimeout(() => {
      setActiveQuery(trimmed);
      updateUrlSearchParams(
        { q: trimmed || null, type: activeType === "all" ? null : activeType },
        "replace"
      );
    }, 260);
    return () => window.clearTimeout(t);
  }, [input, activeQuery, activeType]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = input.trim();
    setActiveQuery(clean);
    updateUrlSearchParams(
      { q: clean || null, type: activeType === "all" ? null : activeType },
      "push"
    );
  }

  function handleSelectType(type: SearchKind) {
    setActiveType(type);
    updateUrlSearchParams(
      { q: activeQuery.trim() || null, type: type === "all" ? null : type },
      "push"
    );
  }

  function handleQuickChip(term: string) {
    setInput(term);
    setActiveQuery(term);
    setActiveType("all");
    updateUrlSearchParams({ q: term, type: null }, "push");
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] pb-24">
      {/* Search Hero */}
      <section className="bg-gradient-to-br from-[#120F2D] via-[#261B68] to-[#3B2FA8] text-white px-4 sm:px-6 pt-8 pb-8 sm:pt-10 sm:pb-10">
        <div className="mx-auto max-w-4xl space-y-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-black tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Global SSCZone Search
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
              Search Everything on SSCZone
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 mt-1">
              Find A–Z Dictionary words, Daily Vocab, Idioms, OWS, PYQ Papers, Questions, Topics, Notes, Current Affairs, Grammar Guides &amp; Tools.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-center bg-white rounded-2xl p-1.5 pl-4 shadow-xl ring-4 ring-white/15">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search any word, question, paper, topic, note, current affairs..."
                className="w-full bg-transparent px-3 py-2.5 text-sm sm:text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
                autoFocus
              />
              {input && (
                <button
                  type="button"
                  onClick={() => {
                    setInput("");
                    setActiveQuery("");
                    setActiveType("all");
                    updateUrlSearchParams({ q: null, type: null }, "push");
                  }}
                  className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-black transition-colors shrink-0 cursor-pointer"
              >
                Search
              </button>
            </div>
          </form>

          {/* Popular Chips */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="text-indigo-200">Try:</span>
            {POPULAR_QUERIES.slice(0, 7).map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleQuickChip(term)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 mt-6 space-y-5">
        {/* Empty State: Quick Hubs */}
        {!activeQuery.trim() && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-black text-slate-900">Quick Access Hubs</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: "English Studio", href: "/english", sub: "Words, RC & Grammar" },
                  { label: "Daily Vocab Hub", href: "/vocab", sub: "Flashcards & Quiz" },
                  { label: "A–Z Dictionary", href: "/english/dictionary", sub: "Hindi Meanings" },
                  { label: "PYQ Papers", href: "/papers", sub: "Shift CBT & PDF" },
                  { label: "Current Affairs", href: "/current-affairs", sub: "Daily News & GK" },
                  { label: "Daily Quiz", href: "/daily-quiz", sub: "Free Practice" },
                  { label: "Subject Notes", href: "/notes", sub: "PDF Revision" },
                  { label: "Candidate Tools", href: "/toolkit", sub: "Rank, Age & Resizer" },
                ].map((hub) => (
                  <Link
                    key={hub.href}
                    href={hub.href}
                    className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 p-3 transition-colors group"
                  >
                    <div className="text-xs font-black text-slate-900 group-hover:text-indigo-700">
                      {hub.label}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{hub.sub}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Query Results */}
        {activeQuery.trim() && (
          <>
            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
              {CATEGORY_META.filter((c) => c.id === "all" || (counts[c.id] || 0) > 0 || activeType === c.id).map(
                (cat) => {
                  const isActive = activeType === cat.id;
                  const count = counts[cat.id] || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectType(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap border transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#120F2D] text-white border-[#120F2D]"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:text-indigo-700"
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                }
              )}
            </div>

            {/* Status Row */}
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>
                {loading
                  ? `Searching across SSCZone for "${activeQuery}"...`
                  : `${results.length} result${results.length === 1 ? "" : "s"} for "${activeQuery}"`}
              </span>
              {loading && <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />}
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-bold text-rose-800">
                {error}
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
                <p className="text-sm font-black text-slate-800">
                  No results found for &ldquo;{activeQuery}&rdquo;
                </p>
                <p className="text-xs text-slate-500">
                  Try shorter keywords like <b>Abate</b>, <b>Percentage</b>, <b>CGL 2024</b>, <b>Idioms</b>, or <b>Polity</b>.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {POPULAR_QUERIES.slice(0, 5).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => handleQuickChip(term)}
                      className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.length > 0 && (
              <div className="space-y-2.5">
                {results.map((item) => {
                  const st = getKindStyle(item.kind);
                  const Icon = st.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="group flex items-start gap-3.5 rounded-2xl bg-white p-4 border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${st.iconCls}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded-full border ${st.badge}`}>
                            {item.badge}
                          </span>
                        </div>
                        <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-700 leading-snug">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.subtitle}</p>
                        )}
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7FB]" />}>
      <SearchContent />
    </Suspense>
  );
}
