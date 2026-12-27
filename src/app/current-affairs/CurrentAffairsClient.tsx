"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  Languages,
  Sun,
  Moon,
  HelpCircle,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import type {
  CurrentAffairsCard,
  CurrentAffairsConfig,
} from "@/lib/current-affairs-store";

interface Props {
  initialConfig: CurrentAffairsConfig;
  initialCards: CurrentAffairsCard[];
  initialCountsByDate: Record<string, number>;
  initialTab?: "feed" | "saved" | "quiz";
}

const SAVED_KEY = "ssczone_ca_saved_ids_v1";
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const CAT_COLORS: Record<string, string> = {
  appointments: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200",
  awards: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
  sports: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  schemes: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  science_defence: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  economy: "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200",
  summits: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200",
  indices: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  books_days: "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200",
  national_gk: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
};

function istTodayIso(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function addDays(iso: string, delta: number): string {
  const dt = new Date(`${iso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function formatShortDate(iso: string): string {
  const dt = new Date(`${iso}T12:00:00Z`);
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function CurrentAffairsClient({
  initialConfig,
  initialCards,
  initialCountsByDate,
  initialTab = "feed",
}: Props) {
  const [tab, setTab] = useState<"feed" | "saved" | "quiz">(initialTab);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [dark, setDark] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(""); // "" = All recent dates
  const [showMonth, setShowMonth] = useState(false);
  const [calCursor, setCalCursor] = useState(() => {
    const t = istTodayIso();
    return { y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) - 1 };
  });
  const [catFilter, setCatFilter] = useState<string>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [inlineAnswers, setInlineAnswers] = useState<Record<string, number>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("theme") === "dark") setDark(true);
      const t = sp.get("tab");
      if (t === "saved" || t === "quiz" || t === "feed") setTab(t);
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {}
  }, []);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const today = istTodayIso();
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  }, [today]);

  const monthCells = useMemo(() => {
    const first = new Date(Date.UTC(calCursor.y, calCursor.m, 1));
    const startPad = first.getUTCDay();
    const total = new Date(Date.UTC(calCursor.y, calCursor.m + 1, 0)).getUTCDate();
    const out: Array<{ iso: string | null; day?: number }> = [];
    for (let i = 0; i < startPad; i++) out.push({ iso: null });
    for (let d = 1; d <= total; d++) {
      const iso = `${calCursor.y}-${String(calCursor.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      out.push({ iso, day: d });
    }
    return out;
  }, [calCursor]);

  const catMap = useMemo(() => {
    const m: Record<string, { label: string; hindiLabel: string }> = {};
    for (const c of initialConfig.categories) {
      m[c.id] = { label: c.label, hindiLabel: c.hindiLabel };
    }
    return m;
  }, [initialConfig.categories]);

  const visibleCards = useMemo(() => {
    return initialCards.filter((c) => {
      if (tab === "saved" && !savedIds.includes(c.id)) return false;
      if (tab === "feed" && selectedDate && c.date !== selectedDate) return false;
      if (catFilter !== "all" && c.category !== catFilter) return false;
      return true;
    });
  }, [initialCards, tab, savedIds, selectedDate, catFilter]);

  const quizPool = useMemo(() => {
    const base = initialCards.filter((c) => c.mcq && c.mcq.options?.length === 4);
    const byDate = selectedDate ? base.filter((c) => c.date === selectedDate) : base;
    return byDate.length > 0 ? byDate : base;
  }, [initialCards, selectedDate]);

  const quizStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    for (const card of quizPool) {
      const picked = quizAnswers[card.id];
      if (picked === undefined || !card.mcq) continue;
      if (picked === card.mcq.ans) correct++;
      else wrong++;
    }
    const score = Number((correct * 2 - wrong * 0.5).toFixed(2));
    return {
      total: quizPool.length,
      answered: correct + wrong,
      correct,
      wrong,
      score,
      max: quizPool.length * 2,
    };
  }, [quizPool, quizAnswers]);

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-[#f4f7fb] text-slate-900 transition-colors dark:bg-[#0b1220] dark:text-slate-100">
        <div className="mx-auto max-w-2xl px-3.5 pb-20 pt-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3">
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                {initialConfig.headerTitle || "Current Affairs"}
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Daily Exam Capsules · SSC CGL, CHSL, CPO &amp; MTS
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Languages className="h-3.5 w-3.5" /> {lang === "en" ? "EN / हि" : "हि / EN"}
              </button>
              <button
                onClick={() => setDark((d) => !d)}
                aria-label="Toggle theme"
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Internal Segmented Tabs: Feed | Saved | Quiz */}
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
            {[
              { id: "feed" as const, label: "Daily Feed" },
              { id: "saved" as const, label: `Saved (${savedIds.length})` },
              { id: "quiz" as const, label: `Attempt Quiz (${quizPool.length})` },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  tab === item.id
                    ? "bg-white text-blue-700 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Calendar Strip + Month Popover */}
          {initialConfig.showCalendar && tab !== "saved" && (
            <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between">
                <button
                  onClick={() => setSelectedDate("")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    selectedDate === ""
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  All Dates ({initialCards.length})
                </button>
                <button
                  onClick={() => setShowMonth((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-extrabold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {showMonth ? "Hide Month" : selectedDate ? formatShortDate(selectedDate) : "Month Calendar"}
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((iso) => {
                  const cnt = initialCountsByDate[iso] || 0;
                  const active = selectedDate === iso;
                  const dt = new Date(`${iso}T12:00:00Z`);
                  return (
                    <button
                      key={iso}
                      onClick={() => setSelectedDate(active ? "" : iso)}
                      className={`flex flex-col items-center rounded-xl border py-2 text-center transition ${
                        active
                          ? "border-blue-600 bg-blue-600 text-white shadow"
                          : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold opacity-80">
                        {dt.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 3)}
                      </span>
                      <span className="text-sm font-black">{iso.slice(8, 10)}</span>
                      <span
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          cnt > 0
                            ? active
                              ? "bg-amber-300"
                              : "bg-emerald-500"
                            : "bg-transparent"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {showMonth && (
                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between">
                    <button
                      onClick={() =>
                        setCalCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))
                      }
                      className="rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-black">
                      {new Date(Date.UTC(calCursor.y, calCursor.m, 1)).toLocaleDateString("en-IN", {
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                    <button
                      onClick={() =>
                        setCalCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))
                      }
                      className="rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
                    {WEEKDAYS.map((w, i) => (
                      <div key={i}>{w}</div>
                    ))}
                  </div>
                  <div className="mt-1 grid grid-cols-7 gap-1">
                    {monthCells.map((cell, i) =>
                      cell.iso ? (
                        <button
                          key={cell.iso}
                          onClick={() => {
                            setSelectedDate(cell.iso!);
                            setShowMonth(false);
                          }}
                          className={`relative rounded-lg py-1.5 text-xs font-bold ${
                            selectedDate === cell.iso
                              ? "bg-blue-600 text-white"
                              : initialCountsByDate[cell.iso]
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                              : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {cell.day}
                          {initialCountsByDate[cell.iso] > 0 && (
                            <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-emerald-500" />
                          )}
                        </button>
                      ) : (
                        <div key={`pad_${i}`} />
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Category Filter Chips */}
          {tab !== "quiz" && (
            <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setCatFilter("all")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold ${
                  catFilter === "all"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                All Categories
              </button>
              {initialConfig.categories
                .filter((c) => c.active)
                .map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCatFilter(cat.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                      catFilter === cat.id
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {lang === "hi" ? cat.hindiLabel : cat.label}
                  </button>
                ))}
            </div>
          )}

          {/* FEED & SAVED */}
          {tab !== "quiz" && (
            <div className="space-y-3">
              {visibleCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  {tab === "saved"
                    ? "No saved capsules yet. Tap the bookmark icon on any card to revise later!"
                    : "No capsules published for this filter yet. Try selecting 'All Dates'."}
                </div>
              ) : (
                visibleCards.map((card) => {
                  const isSaved = savedIds.includes(card.id);
                  const catInfo = catMap[card.category];
                  const bullets =
                    lang === "hi" && card.bullets_hi?.length ? card.bullets_hi : card.bullets_en;
                  const title = lang === "hi" && card.title_hi ? card.title_hi : card.title_en;
                  const staticGk =
                    lang === "hi" && card.static_gk_hi ? card.static_gk_hi : card.static_gk_en;
                  const picked = inlineAnswers[card.id];

                  return (
                    <article
                      key={card.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                              CAT_COLORS[card.category] || CAT_COLORS.national_gk
                            }`}
                          >
                            {lang === "hi" ? catInfo?.hindiLabel || card.category : catInfo?.label || card.category}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {formatShortDate(card.date)}
                          </span>
                          {card.is_high_impact && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                              <Sparkles className="h-3 w-3" /> High Impact
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => toggleSave(card.id)}
                          aria-label={isSaved ? "Remove bookmark" : "Save capsule"}
                          className={`rounded-lg p-1.5 transition ${
                            isSaved
                              ? "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300"
                              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                        </button>
                      </div>

                      <h2 className="text-base font-black leading-snug text-slate-900 dark:text-white">
                        {title}
                      </h2>

                      {initialConfig.showBullets && bullets?.length > 0 && (
                        <ul className="mt-2.5 space-y-1.5 pl-4 text-sm leading-relaxed text-slate-700 list-disc dark:text-slate-200">
                          {bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}

                      {initialConfig.showStaticGk && staticGk && (
                        <div className="mt-3 rounded-xl border border-blue-200/70 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-900 dark:border-sky-500/20 dark:bg-sky-950/40 dark:text-sky-100">
                          <span className="font-black uppercase tracking-wider text-[10px] text-blue-700 dark:text-sky-300 mr-1.5">
                            Static GK:
                          </span>
                          {staticGk}
                        </div>
                      )}

                      {initialConfig.showMcq && card.mcq && (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-800/60">
                          <p className="mb-2 flex items-start gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                            <HelpCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-teal-600 dark:text-teal-400" />
                            <span>{lang === "hi" && card.mcq.q_hi ? card.mcq.q_hi : card.mcq.q_en}</span>
                          </p>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {card.mcq.options.map((opt, idx) => {
                              const answered = picked !== undefined;
                              const isCorrect = idx === card.mcq!.ans;
                              const isChosen = idx === picked;
                              let cls =
                                "border-slate-200 bg-white text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
                              if (answered) {
                                if (isCorrect) {
                                  cls =
                                    "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100";
                                } else if (isChosen) {
                                  cls =
                                    "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-100";
                                }
                              }
                              return (
                                <button
                                  key={idx}
                                  disabled={answered}
                                  onClick={() =>
                                    setInlineAnswers((prev) => ({ ...prev, [card.id]: idx }))
                                  }
                                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${cls}`}
                                >
                                  <span>
                                    {String.fromCharCode(65 + idx)}. {opt}
                                  </span>
                                  {answered && isCorrect && (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  )}
                                  {answered && isChosen && !isCorrect && (
                                    <XCircle className="h-3.5 w-3.5 text-rose-600" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {picked !== undefined && card.mcq.note && (
                            <p className="mt-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              💡 {card.mcq.note}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Source: {card.source_name}</span>
                        {card.source_url && (
                          <a
                            href={card.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-sky-400"
                          >
                            Ref <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* ATTEMPT QUIZ (+2 / -0.5 SSC Scoring) */}
          {tab === "quiz" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">
                      Current Affairs Practice Quiz (+2 / −0.5)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedDate ? `Date: ${formatShortDate(selectedDate)}` : "Latest Capsules"} ·{" "}
                      {quizPool.length} questions
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {quizSubmitted && (
                      <button
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry
                      </button>
                    )}
                    <button
                      onClick={() => setQuizSubmitted(true)}
                      disabled={quizSubmitted || quizStats.answered === 0}
                      className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-extrabold text-white disabled:opacity-50"
                    >
                      Submit Quiz
                    </button>
                  </div>
                </div>

                {quizSubmitted && (
                  <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Score</p>
                      <p className="text-base font-black text-blue-600 dark:text-sky-300">
                        {quizStats.score}/{quizStats.max}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Correct</p>
                      <p className="text-base font-black text-emerald-600">{quizStats.correct}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Wrong</p>
                      <p className="text-base font-black text-rose-600">{quizStats.wrong}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Skipped</p>
                      <p className="text-base font-black text-slate-500">
                        {quizStats.total - quizStats.answered}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {quizPool.map((card, qIdx) => {
                const mcq = card.mcq!;
                const picked = quizAnswers[card.id];
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                      Q{qIdx + 1}. {lang === "hi" && mcq.q_hi ? mcq.q_hi : mcq.q_en}
                    </p>
                    <div className="space-y-1.5">
                      {mcq.options.map((opt, oIdx) => {
                        const chosen = picked === oIdx;
                        const isAns = oIdx === mcq.ans;
                        let cls =
                          "border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";
                        if (quizSubmitted) {
                          if (isAns) {
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100";
                          } else if (chosen) {
                            cls =
                              "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-100";
                          }
                        } else if (chosen) {
                          cls =
                            "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-500/20 dark:text-blue-100";
                        }
                        return (
                          <button
                            key={oIdx}
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [card.id]: oIdx }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${cls}`}
                          >
                            <span>
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </span>
                            {quizSubmitted && isAns && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                            {quizSubmitted && chosen && !isAns && (
                              <XCircle className="h-4 w-4 text-rose-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (mcq.note || card.static_gk_en) && (
                      <p className="mt-2.5 rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-900 dark:bg-sky-950/40 dark:text-sky-100">
                        {[mcq.note, card.static_gk_en].filter(Boolean).join(" · ")}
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
