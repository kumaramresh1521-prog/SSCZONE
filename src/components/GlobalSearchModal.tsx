"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, Loader2, ArrowRight, Sparkles } from "lucide-react";

interface QuickSearchHit {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

const QUICK_LINKS = [
  { label: "English Studio", href: "/english" },
  { label: "Daily Vocab", href: "/vocab" },
  { label: "A–Z Dictionary", href: "/english/dictionary" },
  { label: "PYQ Papers", href: "/papers" },
  { label: "Current Affairs", href: "/current-affairs" },
  { label: "Daily Quiz", href: "/daily-quiz" },
];

export default function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<QuickSearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setTotal(0);
      return;
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const clean = query.trim();
    if (!clean) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    const t = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}&limit=15`, {
          signal: ctrl.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("fail");
        const data = await res.json();
        setResults(Array.isArray(data?.results) ? data.results : []);
        setTotal(data?.counts?.all ?? 0);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setResults([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => window.clearTimeout(t);
  }, [query, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    onClose();
    if (clean) {
      router.push(`/search?q=${encodeURIComponent(clean)}`);
    } else {
      router.push("/search");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-10 sm:pt-24 px-3 sm:px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="w-5 h-5 text-indigo-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dictionary, vocab, PYQ papers, questions, notes, CA..."
            className="flex-1 bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />}
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-black text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ESC
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-2">
          {!query.trim() ? (
            <div className="p-2 space-y-3">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Quick Jump
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-full bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 hover:text-indigo-700 transition-colors"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : results.length === 0 && !loading ? (
            <div className="py-8 text-center text-xs font-semibold text-slate-500">
              No quick matches for &ldquo;{query}&rdquo;. Press Enter for full search.
            </div>
          ) : (
            results.map((hit) => (
              <Link
                key={hit.id}
                href={hit.href}
                onClick={onClose}
                className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-indigo-50 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-800 shrink-0">
                      {hit.badge}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-indigo-700 truncate">
                      {hit.title}
                    </span>
                  </div>
                  {hit.subtitle && (
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{hit.subtitle}</div>
                  )}
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-600 shrink-0 mt-1" />
              </Link>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px]">
          <span className="text-slate-500 font-semibold">
            {query.trim() ? `${total} total matches` : "Press Ctrl+K anytime to search"}
          </span>
          <Link
            href={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"}
            onClick={onClose}
            className="font-black text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
          >
            {query.trim() ? "See all results" : "Open full search"} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
