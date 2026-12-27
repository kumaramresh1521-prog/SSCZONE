"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Bookmark, CheckCircle2, Search, Sparkles } from "lucide-react";

export interface VocabItem {
  id: string;
  type: "idiom" | "ows" | "syn_ant";
  term: string;
  meaning_en: string;
  meaning_hi: string;
  example?: string;
  extra?: string; // e.g. Synonyms / Antonyms
}

const SAVED_VOCAB_KEY = "ssczone_saved_vocab_v1";

export default function VocabClient({ items }: { items: VocabItem[] }) {
  const [dark, setDark] = useState(false);
  const [type, setType] = useState<"all" | "idiom" | "ows" | "syn_ant">("all");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("theme") === "dark") setDark(true);
      const raw = localStorage.getItem(SAVED_VOCAB_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, []);

  const toggleSave = (id: string) => {
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(SAVED_VOCAB_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (onlySaved && !saved.includes(item.id)) return false;
      if (type !== "all" && item.type !== type) return false;
      if (q) {
        const hay = `${item.term} ${item.meaning_en} ${item.meaning_hi} ${item.extra || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, type, query, onlySaved, saved]);

  const badge = (t: VocabItem["type"]) => {
    if (t === "idiom") return { label: "Idiom & Phrase", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" };
    if (t === "ows") return { label: "One Word Sub.", cls: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200" };
    return { label: "Syn / Ant", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200" };
  };

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
        <div className="mx-auto max-w-2xl px-3.5 pb-20 pt-4">
          <div className="mb-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 p-4 text-white shadow">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <h1 className="text-lg font-black">Daily SSC Vocab Capsule</h1>
            </div>
            <p className="mt-0.5 text-xs text-blue-100">
              High-frequency Idioms, One Word Substitutions &amp; Synonyms/Antonyms (Bilingual)
            </p>
          </div>

          <div className="mb-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search word or meaning..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              { id: "all" as const, label: "All" },
              { id: "idiom" as const, label: "Idioms" },
              { id: "ows" as const, label: "One Word Sub." },
              { id: "syn_ant" as const, label: "Synonyms/Antonyms" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setOnlySaved(false);
                  setType(t.id);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                  !onlySaved && type === t.id
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              onClick={() => setOnlySaved((v) => !v)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                onlySaved
                  ? "bg-amber-500 text-white"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              Saved ({saved.length})
            </button>
          </div>

          <div className="space-y-3">
            {filtered.map((item) => {
              const b = badge(item.type);
              const isSaved = saved.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${b.cls}`}>
                      {b.label}
                    </span>
                    <button
                      onClick={() => toggleSave(item.id)}
                      className={`rounded-lg p-1.5 ${
                        isSaved
                          ? "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300"
                          : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                    </button>
                  </div>
                  <h2 className="mt-2 text-base font-black text-slate-900 dark:text-white">
                    {item.term}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {item.meaning_en}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.meaning_hi}</p>
                  {item.extra && (
                    <div className="mt-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                      {item.extra}
                    </div>
                  )}
                  {item.example && (
                    <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
                      <BookOpen className="mr-1 inline h-3 w-3" /> {item.example}
                    </p>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                No matching vocabulary entries found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
