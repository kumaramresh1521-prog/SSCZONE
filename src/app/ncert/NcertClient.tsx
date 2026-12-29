"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, HelpCircle, XCircle, Layers } from "lucide-react";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";

export interface NcertBookItem {
  id: string;
  classLevel: number;
  subject: string;
  title: string;
  chapters: number;
  summary: string;
}

export interface NcertMcqItem {
  id: string;
  classLevel: number;
  subject: string;
  question: string;
  options: [string, string, string, string];
  ans: 0 | 1 | 2 | 3;
  explanation: string;
}

interface Props {
  books: NcertBookItem[];
  mcqs: NcertMcqItem[];
}

export default function NcertClient({ books, mcqs }: Props) {
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<"books" | "mcqs">("books");
  const [cls, setCls] = useState<number>(0); // 0 = All classes
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("theme") === "dark") setDark(true);
      const t = sp.get("tab");
      if (t === "books" || t === "mcqs") setTab(t);
      const c = Number(sp.get("class") || 0);
      if (c > 0) setCls(c);
    } catch {}
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const t = getUrlSearchParam("tab");
      setTab(t === "mcqs" ? "mcqs" : "books");
      const c = Number(getUrlSearchParam("class") || 0);
      setCls(c > 0 ? c : 0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTab = (next: "books" | "mcqs") => {
    setTab(next);
    updateUrlSearchParams({ tab: next === "books" ? null : next });
  };

  const navigateClass = (next: number) => {
    setCls(next);
    updateUrlSearchParams({ class: next === 0 ? null : String(next) });
  };

  const classLevels = useMemo(() => {
    const s = new Set<number>([...books.map((b) => b.classLevel), ...mcqs.map((m) => m.classLevel)]);
    return Array.from(s).sort((a, b) => a - b);
  }, [books, mcqs]);

  const filteredBooks = useMemo(
    () => books.filter((b) => cls === 0 || b.classLevel === cls),
    [books, cls]
  );
  const filteredMcqs = useMemo(
    () => mcqs.filter((m) => cls === 0 || m.classLevel === cls),
    [mcqs, cls]
  );

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
        <div className="mx-auto max-w-2xl px-3.5 pb-20 pt-4">
          <div className="mb-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white shadow">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              <h1 className="text-lg font-black">NCERT Books &amp; MCQs</h1>
            </div>
            <p className="mt-0.5 text-xs text-emerald-50">
              SSC GS Foundation · Class 6–12 Chapter Highlights &amp; Practice MCQs
            </p>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
            <button
              onClick={() => navigateTab("books")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${
                tab === "books"
                  ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-950 dark:text-emerald-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> NCERT Books ({filteredBooks.length})
            </button>
            <button
              onClick={() => navigateTab("mcqs")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${
                tab === "mcqs"
                  ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-950 dark:text-emerald-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" /> NCERT MCQs ({filteredMcqs.length})
            </button>
          </div>

          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => navigateClass(0)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                cls === 0
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              All Classes
            </button>
            {classLevels.map((lvl) => (
              <button
                key={lvl}
                onClick={() => navigateClass(lvl)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                  cls === lvl
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                Class {lvl}
              </button>
            ))}
          </div>

          {tab === "books" ? (
            <div className="space-y-3">
              {filteredBooks.map((book) => (
                <div
                  key={book.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      Class {book.classLevel} · {book.subject}
                    </span>
                    <span className="text-slate-400">{book.chapters} Chapters</span>
                  </div>
                  <h2 className="mt-2 text-base font-black text-slate-900 dark:text-white">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {book.summary}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMcqs.map((m, idx) => {
                const picked = answers[m.id];
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Class {m.classLevel} · {m.subject}
                    </p>
                    <p className="mb-2.5 text-sm font-extrabold text-slate-900 dark:text-white">
                      Q{idx + 1}. {m.question}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {m.options.map((opt, oIdx) => {
                        const answered = picked !== undefined;
                        const isAns = oIdx === m.ans;
                        const isChosen = oIdx === picked;
                        let cls =
                          "border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";
                        if (answered) {
                          if (isAns) {
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100";
                          } else if (isChosen) {
                            cls =
                              "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-100";
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            disabled={answered}
                            onClick={() => setAnswers((p) => ({ ...p, [m.id]: oIdx }))}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold ${cls}`}
                          >
                            <span>
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </span>
                            {answered && isAns && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                            {answered && isChosen && !isAns && (
                              <XCircle className="h-4 w-4 text-rose-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== undefined && (
                      <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                        💡 {m.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
