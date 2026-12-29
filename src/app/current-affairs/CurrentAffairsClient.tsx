"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdBanner from "@/components/AdBanner";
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
  List as ListIcon,
  GalleryVerticalEnd,
} from "lucide-react";
import type {
  CurrentAffairsCard,
  CurrentAffairsConfig,
} from "@/lib/current-affairs-store";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";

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
  const [config, setConfig] = useState<CurrentAffairsConfig>(initialConfig);
  const [cards, setCards] = useState<CurrentAffairsCard[]>(initialCards || []);
  const [countsByDate, setCountsByDate] = useState<Record<string, number>>(initialCountsByDate || {});
  const [tab, setTab] = useState<"feed" | "news" | "saved" | "quiz">(initialTab);
  const [newsGroupFilter, setNewsGroupFilter] = useState<"all" | "official" | "editorial" | "economy" | "national">("all");
  const [readMode, setReadMode] = useState<"list" | "swipe">("list");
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
  const [embed, setEmbed] = useState(false);
  const [quizOnlySaved, setQuizOnlySaved] = useState(false);
  const [inlineAnswers, setInlineAnswers] = useState<Record<string, number>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("embed") === "app") setEmbed(true);
      if (sp.get("theme") === "dark") setDark(true);
      const t = sp.get("tab");
      if (t === "saved" || t === "quiz" || t === "feed" || t === "news") setTab(t);
      const d = sp.get("date");
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) setSelectedDate(d);
      const c = sp.get("cat");
      if (c) setCatFilter(c);
      const m = sp.get("mode");
      if (m === "list" || m === "swipe") setReadMode(m);
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {}
  }, []);

  // Keep page fresh even across browser Back/bfcache or already-open tabs
  useEffect(() => {
    let active = true;
    const refreshLive = async () => {
      try {
        const res = await fetch("/api/current-affairs", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active || !data?.success) return;
        if (data.config) setConfig(data.config);
        if (Array.isArray(data.cards)) setCards(data.cards);
        if (data.countsByDate && typeof data.countsByDate === "object") {
          setCountsByDate(data.countsByDate);
        }
      } catch {}
    };
    void refreshLive();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refreshLive();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onVisibility);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onVisibility);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const t = getUrlSearchParam("tab");
      setTab(t === "saved" || t === "quiz" || t === "news" || t === "feed" ? t : initialTab);
      const d = getUrlSearchParam("date");
      setSelectedDate(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "");
      setCatFilter(getUrlSearchParam("cat") || "all");
      const m = getUrlSearchParam("mode");
      setReadMode(m === "swipe" ? "swipe" : "list");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [initialTab]);

  const navigateTab = (next: "feed" | "news" | "saved" | "quiz") => {
    setTab(next);
    updateUrlSearchParams({ tab: next === "feed" ? null : next });
  };

  const navigateDate = (next: string) => {
    setSelectedDate(next);
    updateUrlSearchParams({ date: next || null });
  };

  const navigateCat = (next: string) => {
    setCatFilter(next);
    updateUrlSearchParams({ cat: next === "all" ? null : next });
  };

  const navigateMode = (next: "list" | "swipe") => {
    setReadMode(next);
    updateUrlSearchParams({ mode: next === "list" ? null : next });
  };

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
    for (const c of config.categories) {
      m[c.id] = { label: c.label, hindiLabel: c.hindiLabel };
    }
    return m;
  }, [config.categories]);

  const cleanCards = useMemo(
    () => (cards || []).filter((c) => c && !String(c.id || "").startsWith("ca_seed_")),
    [cards]
  );

  const visibleCards = useMemo(() => {
    return cleanCards.filter((c) => {
      if (tab === "saved" && !savedIds.includes(c.id)) return false;
      if (tab === "feed" && selectedDate && c.date !== selectedDate) return false;
      if (catFilter !== "all" && c.category !== catFilter) return false;
      return true;
    });
  }, [cleanCards, tab, savedIds, selectedDate, catFilter]);

  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
  }, [selectedDate]);

  const quizPool = useMemo(() => {
    const pickCards = (list: CurrentAffairsCard[]) => {
      const out: Array<{ qKey: string; cardId: string; card: CurrentAffairsCard; mcq: NonNullable<CurrentAffairsCard["mcq"]> }> = [];
      for (const c of list) {
        const arr = Array.isArray(c.mcqs) && c.mcqs.length > 0 ? c.mcqs : c.mcq ? [c.mcq] : [];
        arr.forEach((m, mi) => {
          if (m && Array.isArray(m.options) && m.options.length === 4 && m.q_en?.trim()) {
            out.push({ qKey: mi === 0 ? c.id : `${c.id}_q${mi}`, cardId: c.id, card: c, mcq: m });
          }
        });
      }
      return out;
    };
    const byDate = selectedDate ? pickCards(cleanCards.filter((c) => c.date === selectedDate)) : [];
    return byDate.length > 0 ? byDate : pickCards(cleanCards);
  }, [cleanCards, selectedDate]);

  const quizStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    for (const item of quizPool) {
      const picked = quizAnswers[item.qKey];
      if (picked === undefined) continue;
      if (picked === item.mcq.ans) correct++;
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
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#0b1220] dark:text-slate-100 pb-16">
        {/* Website-Matching Clean Header */}
        {!embed && (
          <section className="bg-white border-b border-slate-200/80 py-5 px-4 dark:bg-slate-900 dark:border-slate-800">
            <div className="mx-auto max-w-5xl">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-2">
                <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
                <span>/</span>
                <span className="text-slate-800 font-semibold dark:text-slate-200">Current Affairs</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {config.headerTitle || "Daily Current Affairs"}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    3-bullet exam updates, Static GK &amp; SSC-pattern practice quiz
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTab(tab === "quiz" ? "feed" : "quiz")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold border transition cursor-pointer ${
                      tab === "quiz"
                        ? "bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
                        : "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    {tab === "quiz" ? "Back to Feed" : `CA Quiz (${quizPool.length})`}
                  </button>
                  <button
                    onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-extrabold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <Languages className="h-3.5 w-3.5" /> {lang === "en" ? "EN / हि" : "हि / EN"}
                  </button>
                  <button
                    onClick={() => setDark((d) => !d)}
                    aria-label="Toggle theme"
                    className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 cursor-pointer"
                  >
                    {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {!embed && (
          <div className="mx-auto max-w-5xl px-4">
            <AdBanner slot="ca-top-banner" className="my-3" />
          </div>
        )}

        <div className={`mx-auto ${readMode === "swipe" && tab !== "news" && tab !== "quiz" ? "max-w-2xl" : "max-w-5xl"} px-4 pt-3`}>
          {embed && (
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  {config.headerTitle || "Current Affairs"}
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Daily Exam Updates · SSC CGL, CHSL, CPO &amp; MTS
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
          )}

          {/* Internal Segmented Tabs: Daily Feed | News | Saved (Quiz opens separately via ?tab=quiz) */}
          {tab !== "quiz" && (
            <div className="mb-3 flex items-center gap-2">
              <div className={`grid flex-1 ${config.showNewsTab !== false ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800`}>
                {[
                  { id: "feed" as const, label: "Daily Feed" },
                  ...(config.showNewsTab !== false ? [{ id: "news" as const, label: "News" }] : []),
                  { id: "saved" as const, label: `Saved (${savedIds.length})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigateTab(item.id)}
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
              {tab !== "news" && (
                <div className="flex items-center gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
                  <button
                    onClick={() => navigateMode("list")}
                    aria-label="List mode"
                    className={`rounded-xl p-2 transition ${
                      readMode === "list"
                        ? "bg-white text-blue-700 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => navigateMode("swipe")}
                    aria-label="Scroll card mode"
                    className={`rounded-xl p-2 transition ${
                      readMode === "swipe"
                        ? "bg-white text-blue-700 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <GalleryVerticalEnd className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Compact Horizontal Date Bar + On-Demand Month Calendar */}
          {config.showCalendar && tab !== "saved" && tab !== "news" && (
            <div className="mb-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() => navigateDate("")}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap cursor-pointer ${
                      selectedDate === ""
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    All
                  </button>
                  {weekDays.slice().reverse().map((iso) => {
                    const cnt = countsByDate[iso] || 0;
                    const active = selectedDate === iso;
                    const label = iso === today ? "Today" : formatShortDate(iso);
                    return (
                      <button
                        key={iso}
                        onClick={() => navigateDate(active ? "" : iso)}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                          active
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <span>{label}</span>
                        {cnt > 0 && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              active ? "bg-amber-300" : "bg-emerald-500"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setShowMonth((v) => !v)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                    showMonth
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{showMonth ? "Hide" : "Month"}</span>
                </button>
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
                            navigateDate(cell.iso!);
                            setShowMonth(false);
                          }}
                          className={`relative rounded-lg py-1.5 text-xs font-bold ${
                            selectedDate === cell.iso
                              ? "bg-blue-600 text-white"
                              : countsByDate[cell.iso]
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                              : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {cell.day}
                          {countsByDate[cell.iso] > 0 && (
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
          {tab !== "quiz" && tab !== "news" && (
            <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => navigateCat("all")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold ${
                  catFilter === "all"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                All Categories
              </button>
              {config.categories
                .filter((c) => c.active)
                .map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => navigateCat(cat.id)}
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

          {/* NEWS SOURCES TAB */}
          {tab === "news" && (
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: "all", label: "All Sources" },
                    { id: "official", label: "Official Govt" },
                    { id: "editorial", label: "Editorial" },
                    { id: "economy", label: "Economy" },
                    { id: "national", label: "National" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setNewsGroupFilter(g.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                      newsGroupFilter === g.id
                        ? "bg-blue-600 text-white"
                        : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Trusted portals &amp; newspapers · Opens in a new browser tab
              </p>
              {(config.newsSources || [])
                .filter((s) => s.active !== false && (newsGroupFilter === "all" || s.group === newsGroupFilter))
                .map((src) => {
                  const colorMap: Record<string, string> = {
                    amber: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/30",
                    indigo: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-500/30",
                    sky: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-500/30",
                    rose: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/30",
                    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/30",
                    teal: "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-500/30",
                    violet: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/30",
                  };
                  const cls = colorMap[src.color] || colorMap.sky;
                  return (
                    <a
                      key={src.id}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500/40"
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-black ${cls}`}>
                        {src.shortCode}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-black text-slate-900 dark:text-white">
                            {src.name}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${cls}`}>
                            {src.group === "official" ? "Official Govt" : src.group}
                          </span>
                        </div>
                        {src.subtitle && (
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {src.subtitle}
                          </p>
                        )}
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </div>
                    </a>
                  );
                })}
            </div>
          )}

          {/* FEED & SAVED (Responsive 2-col on desktop List mode, clean deck in Swipe mode) */}
          {tab !== "quiz" && tab !== "news" && (
            <div className={readMode === "swipe" ? "h-[72vh] overflow-y-auto snap-y snap-mandatory space-y-4 pr-1" : "grid grid-cols-1 md:grid-cols-2 gap-4"}>
              {visibleCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  {tab === "saved"
                    ? "No saved articles yet. Tap the bookmark icon on any card to revise later!"
                    : "No updates published for this filter yet. Try selecting 'All Dates'."}
                </div>
              ) : (
                visibleCards.map((card, cIdx) => {
                  const isSaved = savedIds.includes(card.id);
                  const catInfo = catMap[card.category];
                  const bullets =
                    lang === "hi" && card.bullets_hi?.length ? card.bullets_hi : card.bullets_en;
                  const title = lang === "hi" && card.title_hi ? card.title_hi : card.title_en;
                  const staticGk =
                    lang === "hi" && card.static_gk_hi ? card.static_gk_hi : card.static_gk_en;

                  return (
                    <article
                      key={card.id}
                      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
                        readMode === "swipe"
                          ? "snap-start min-h-[68vh] flex flex-col justify-between"
                          : "p-4"
                      }`}
                    >
                      {readMode === "swipe" && (
                        <div className="relative flex h-44 flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-600/10 via-indigo-500/10 to-sky-500/10 px-5 py-4 dark:from-indigo-950/70 dark:via-slate-900 dark:to-sky-950/50">
                          {card.image_url && /^https?:\/\//i.test(card.image_url) && (
                            <>
                              <img
                                src={card.image_url}
                                alt={title}
                                className="absolute inset-0 h-full w-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/20 to-slate-950/70" />
                            </>
                          )}
                          <div className="relative z-10 flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                                  card.image_url
                                    ? "bg-slate-900/75 text-white"
                                    : CAT_COLORS[card.category] || CAT_COLORS.national_gk
                                }`}
                              >
                                {lang === "hi" ? catInfo?.hindiLabel || card.category : catInfo?.label || card.category}
                              </span>
                              {card.is_high_impact && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                                  <Sparkles className="h-3 w-3" /> High Impact
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => toggleSave(card.id)}
                              aria-label={isSaved ? "Remove bookmark" : "Save update"}
                              className={`rounded-xl border p-1.5 transition ${
                                isSaved
                                  ? "border-amber-300 bg-amber-100 text-amber-600 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300"
                                  : card.image_url
                                  ? "border-white/30 bg-slate-900/60 text-white"
                                  : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                            </button>
                          </div>
                          <div className={`relative z-10 flex items-center justify-between text-[11px] font-bold ${card.image_url ? "text-white" : "text-slate-600 dark:text-slate-300"}`}>
                            <span>{formatShortDate(card.date)} · {card.source_name}</span>
                          </div>
                        </div>
                      )}

                      <div className={readMode === "swipe" ? "flex flex-1 flex-col justify-between p-5" : ""}>
                        <div>
                          {readMode !== "swipe" && (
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
                                aria-label={isSaved ? "Remove bookmark" : "Save update"}
                                className={`rounded-lg p-1.5 transition ${
                                  isSaved
                                    ? "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300"
                                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                }`}
                              >
                                <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                              </button>
                            </div>
                          )}

                          <h2 className={`${readMode === "swipe" ? "text-xl" : "text-base"} font-black leading-snug text-slate-900 dark:text-white`}>
                            {title}
                          </h2>
                          {readMode === "swipe" && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-sky-500/20 dark:text-sky-200">
                                {card.ssc_score ? `SSC Score ${card.ssc_score}/100` : "Exam Focused"}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                ~1 min read
                              </span>
                              {(card.title_hi || card.bullets_hi?.length) && (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                  EN / हि
                                </span>
                              )}
                            </div>
                          )}

                          {(lang === "hi" && card.summary_hi ? card.summary_hi : card.summary_en) && (
                            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              {lang === "hi" && card.summary_hi ? card.summary_hi : card.summary_en}
                            </p>
                          )}

                          {config.showBullets && bullets?.length > 0 && (
                            <ul className={`mt-3 ${readMode === "swipe" ? "space-y-2 text-[14px]" : "space-y-1.5 pl-4 list-disc text-sm"} leading-relaxed text-slate-700 dark:text-slate-200`}>
                              {bullets.slice(0, readMode === "swipe" ? 3 : bullets.length).map((b, i) => (
                                <li
                                  key={i}
                                  className={readMode === "swipe" ? "flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-700/70 dark:bg-slate-800/70" : ""}
                                >
                                  {readMode === "swipe" && (
                                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-100 text-[10px] font-black text-blue-700 dark:bg-sky-500/20 dark:text-sky-200">
                                      0{i + 1}
                                    </span>
                                  )}
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {config.showStaticGk && staticGk && (
                          <div className="mt-4 rounded-xl border border-blue-200/70 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-900 dark:border-sky-500/20 dark:bg-sky-950/40 dark:text-sky-100">
                            <span className="mr-1.5 text-[10px] font-black uppercase tracking-wider text-blue-700 dark:text-sky-300">
                              Static GK:
                            </span>
                            {staticGk}
                          </div>
                        )}
                      </div>

                      <div className={readMode === "swipe" ? "border-t border-slate-200 px-5 py-3 dark:border-slate-800" : "mt-4 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400"}>
                        {readMode === "swipe" && (
                          <div className="mb-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-blue-600 dark:bg-sky-400"
                              style={{ width: `${Math.round(((cIdx + 1) / Math.max(1, visibleCards.length)) * 100)}%` }}
                            />
                          </div>
                        )}
                        <div className="flex w-full items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>
                            Source: {card.source_name}
                          </span>
                          {card.source_url && /^https?:\/\//i.test(card.source_url) && (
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
                      {selectedDate ? `Date: ${formatShortDate(selectedDate)}` : "Latest Updates"} ·{" "}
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
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setQuizOnlySaved(false)}
                    className={`flex-1 rounded-xl border py-1.5 text-xs font-extrabold cursor-pointer ${
                      !quizOnlySaved
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    All Questions ({quizPool.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizOnlySaved(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-extrabold cursor-pointer ${
                      quizOnlySaved
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${quizOnlySaved ? "fill-current" : "text-amber-500"}`} />
                    Saved ({quizPool.filter((it) => savedIds.includes(it.qKey) || savedIds.includes(it.cardId)).length})
                  </button>
                </div>
              </div>

              {quizPool.filter((it) => !quizOnlySaved || savedIds.includes(it.qKey) || savedIds.includes(it.cardId)).length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  {quizOnlySaved
                    ? "No saved quiz questions yet. Bookmark any question to revise it here."
                    : "No CA quiz questions published yet. Add questions in the admin panel to show them here."}
                </div>
              )}

              {quizPool
                .filter((it) => !quizOnlySaved || savedIds.includes(it.qKey) || savedIds.includes(it.cardId))
                .map(({ qKey, card, mcq }, qIdx) => {
                  const picked = quizAnswers[qKey];
                  const isSavedQ = savedIds.includes(qKey);
                  return (
                    <div
                      key={qKey}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Q{qIdx + 1}. {lang === "hi" && mcq.q_hi ? mcq.q_hi : mcq.q_en}
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleSave(qKey)}
                          aria-label="Save quiz question"
                          className={`rounded-lg border p-1.5 shrink-0 cursor-pointer ${
                            isSavedQ
                              ? "border-amber-300 bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300"
                              : "border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800"
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isSavedQ ? "fill-current" : ""}`} />
                        </button>
                      </div>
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
                              setQuizAnswers((prev) => ({ ...prev, [qKey]: oIdx }))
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
                    {quizSubmitted && (mcq.note || card.static_gk_hi || card.static_gk_en) && (
                      <p className="mt-2.5 rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-900 dark:bg-sky-950/40 dark:text-sky-100">
                        {[
                          mcq.note,
                          lang === "hi" && card.static_gk_hi ? card.static_gk_hi : card.static_gk_en,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {!embed && (
          <div className="mx-auto max-w-5xl px-4 mt-6">
            <AdBanner slot="ca-bottom-banner" className="my-3" />
          </div>
        )}
      </div>
    </div>
  );
}
