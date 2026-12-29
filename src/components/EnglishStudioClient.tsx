"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Volume2,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Clock,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  X,
  RefreshCw,
  Award,
  Layers,
  GraduationCap,
  HelpCircle,
  FileText,
  Languages,
  Trash2,
  Check,
  Zap,
} from "lucide-react";
import {
  IDIOMS_LIST,
  OWS_LIST,
  PHRASAL_VERBS_LIST,
  CONFUSING_PAIRS_LIST,
  GRAMMAR_RULES_DAILY,
  getWordSlug,
  type ConfusingPair,
  type EnglishBlogCard,
  type EnglishTopicSummary,
  type GrammarRuleCard,
  type IdiomItem,
  type LiveEnglishQuestion,
  type EditorialPassage,
  type OwsItem,
  type PhrasalVerbItem,
  type VocabWord,
} from "@/lib/english-studio-data";
import {
  DEFAULT_ENGLISH_UI_CONFIG,
  HERO_THEME_CLASSES,
  type EnglishStudioUiConfig,
} from "@/lib/english-studio-config";
import {
  EnglishBentoGrid,
  ExamEnglishCards,
  FreeWordListsGrid,
  MostSearchedWordsSection,
  DailyHabitTimeline,
} from "@/components/EnglishShowcaseSections";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";

interface SavedEntry {
  id: string;
  label: string;
  hindi: string;
  kind: "Word" | "Idiom" | "OWS" | "Phrasal";
  detail: string;
  savedAt: string;
  mastered?: boolean;
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  kind: "Word" | "Idiom" | "OWS" | "Phrasal" | "Pair" | "Rule" | "Guide";
  href?: string;
  sectionId?: string;
}

interface EnglishStudioClientProps {
  vocabWords: VocabWord[];
  editorialPassages: EditorialPassage[];
  topics: EnglishTopicSummary[];
  totalQuestions: number;
  englishBlogs: EnglishBlogCard[];
  quizPool: LiveEnglishQuestion[];
  uiConfig?: EnglishStudioUiConfig;
  customLists?: {
    idioms?: IdiomItem[];
    ows?: OwsItem[];
    phrasal?: PhrasalVerbItem[];
    pairs?: ConfusingPair[];
    rules?: GrammarRuleCard[];
  };
}

const STORAGE_KEY = "ssczone_english_saved_v1";
const DAY_LABELS = ["Today", "Day −1", "Day −2", "Day −3", "Day −4", "Day −5"];
const IDIOM_CATS = ["All", "Colours", "Animals", "Body Parts", "Human Nature", "Situations"] as const;
const OWS_CATS = ["All", "People", "Government (-cracy)", "Killings (-cide)", "Phobia & Mania", "Study (-logy)"] as const;
const PHRASAL_ROOTS = ["All", "Give", "Put", "Call", "Look", "Break", "Take", "Bring", "Get"] as const;

export default function EnglishStudioClient({
  vocabWords,
  editorialPassages,
  topics,
  totalQuestions,
  englishBlogs,
  quizPool,
  uiConfig = DEFAULT_ENGLISH_UI_CONFIG,
  customLists,
}: EnglishStudioClientProps) {
  const activeIdioms = customLists?.idioms && customLists.idioms.length > 0 ? customLists.idioms : IDIOMS_LIST;
  const activeOws = customLists?.ows && customLists.ows.length > 0 ? customLists.ows : OWS_LIST;
  const activePhrasals = customLists?.phrasal && customLists.phrasal.length > 0 ? customLists.phrasal : PHRASAL_VERBS_LIST;
  const activePairs = customLists?.pairs && customLists.pairs.length > 0 ? customLists.pairs : CONFUSING_PAIRS_LIST;
  const activeRules = customLists?.rules && customLists.rules.length > 0 ? customLists.rules : GRAMMAR_RULES_DAILY;
  const activeFaqs = uiConfig.faqs?.length ? uiConfig.faqs : DEFAULT_ENGLISH_UI_CONFIG.faqs;
  const heroGradient = HERO_THEME_CLASSES[uiConfig.hero.theme] || HERO_THEME_CLASSES["royal-indigo"];
  const trendingChips = uiConfig.hero.trendingChips?.length ? uiConfig.hero.trendingChips : DEFAULT_ENGLISH_UI_CONFIG.hero.trendingChips;
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDay, setActiveDay] = useState(0);
  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [selectedWordPopup, setSelectedWordPopup] = useState<EditorialPassage["vocabWords"][number] | null>(null);
  const [showHindiSummary, setShowHindiSummary] = useState(false);
  const [readerFontLarge, setReaderFontLarge] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [rcAnswers, setRcAnswers] = useState<Record<string, number>>({});

  // Live 5-Q Quiz state
  const [quizPage, setQuizPage] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Reference lists state
  const [activeListTab, setActiveListTab] = useState<"idioms" | "ows" | "phrasal" | "pairs" | "rules">("idioms");
  const [idiomCat, setIdiomCat] = useState<string>("All");
  const [owsCat, setOwsCat] = useState<string>("All");
  const [phrasalRoot, setPhrasalRoot] = useState<string>("All");
  const [listFilter, setListFilter] = useState("");

  // Exam topics filter
  const [topicKindFilter, setTopicKindFilter] = useState<"All" | "Vocab" | "Grammar" | "Comprehension">("All");

  // Saved words drawer
  const [savedItems, setSavedItems] = useState<SavedEntry[]>([]);
  const [savedOpen, setSavedOpen] = useState(false);
  const [audioMsg, setAudioMsg] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [goalWordsDone, setGoalWordsDone] = useState(false);

  const editorialRef = useRef<HTMLElement | null>(null);

  // Load saved revision notebook + daily goal + URL tab state
  useEffect(() => {
    try {
      const listParam = getUrlSearchParam("list");
      if (["idioms", "ows", "phrasal", "pairs", "rules"].includes(listParam)) {
        setActiveListTab(listParam as "idioms" | "ows" | "phrasal" | "pairs" | "rules");
      }
      const dayParam = Number(getUrlSearchParam("day"));
      if (Number.isInteger(dayParam) && dayParam >= 0 && dayParam < DAY_LABELS.length) {
        setActiveDay(dayParam);
      }
      const onPopState = () => {
        const lp = getUrlSearchParam("list");
        if (["idioms", "ows", "phrasal", "pairs", "rules"].includes(lp)) {
          setActiveListTab(lp as "idioms" | "ows" | "phrasal" | "pairs" | "rules");
        } else {
          setActiveListTab("idioms");
        }
        const dp = Number(getUrlSearchParam("day") || 0);
        setActiveDay(Number.isInteger(dp) && dp >= 0 && dp < DAY_LABELS.length ? dp : 0);
      };
      window.addEventListener("popstate", onPopState);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedItems(parsed);
      }
      const gKey = `ssczone_eng_goal_${new Date().toISOString().slice(0, 10)}`;
      if (localStorage.getItem(gKey) === "1") setGoalWordsDone(true);
      return () => window.removeEventListener("popstate", onPopState);
    } catch {}
  }, []);

  const markWordsDone = () => {
    setGoalWordsDone(true);
    try {
      localStorage.setItem(`ssczone_eng_goal_${new Date().toISOString().slice(0, 10)}`, "1");
    } catch {}
  };

  // Persist saved items
  const persistSaved = (next: SavedEntry[]) => {
    setSavedItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const savedIdSet = useMemo(() => new Set(savedItems.map((s) => s.id)), [savedItems]);

  const toggleSave = (entry: Omit<SavedEntry, "savedAt" | "mastered">) => {
    if (savedIdSet.has(entry.id)) {
      persistSaved(savedItems.filter((s) => s.id !== entry.id));
    } else {
      persistSaved([{ ...entry, savedAt: new Date().toISOString().slice(0, 10), mastered: false }, ...savedItems]);
    }
  };

  const toggleMastered = (id: string) => {
    persistSaved(savedItems.map((s) => (s.id === id ? { ...s, mastered: !s.mastered } : s)));
  };

  // Reading timer
  useEffect(() => {
    if (!timerRunning) return;
    const t = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [timerRunning]);

  // Browser TTS audio pronunciation
  const speakWord = (text: string, slow = false) => {
    if (typeof window === "undefined" || typeof window.speechSynthesis === "undefined") {
      setAudioMsg("Audio pronunciation requires a browser with speech support.");
      globalThis.setTimeout(() => setAudioMsg(null), 2600);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-IN";
      utter.rate = slow ? 0.62 : 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      setAudioMsg("Could not play audio on this device.");
      globalThis.setTimeout(() => setAudioMsg(null), 2600);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const wordOfDay =
    (uiConfig.hero.featuredWordSlug
      ? vocabWords.find((w) => (w.slug || getWordSlug(w.word)) === uiConfig.hero.featuredWordSlug.toLowerCase())
      : undefined) || vocabWords[0];
  const dayWords = useMemo(
    () => vocabWords.filter((w) => w.dayGroup === activeDay),
    [vocabWords, activeDay]
  );

  const activePassage = editorialPassages[activePassageIdx] || editorialPassages[0];

  const handleSelectPassage = (idx: number, shouldScroll = true) => {
    setActivePassageIdx(idx);
    setSelectedWordPopup(null);
    setShowHindiSummary(false);
    setTimerRunning(false);
    setTimerSeconds(0);
    if (shouldScroll) {
      editorialRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Live 5-question slice from pool
  const currentQuizSet = useMemo(() => {
    const size = 5;
    if (quizPool.length <= size) return quizPool;
    const start = (quizPage * size) % quizPool.length;
    const out: LiveEnglishQuestion[] = [];
    for (let i = 0; i < size; i++) {
      out.push(quizPool[(start + i) % quizPool.length]);
    }
    return out;
  }, [quizPool, quizPage]);

  const quizScore = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of currentQuizSet) {
      const k = String(q.id);
      if (quizAnswers[k] !== undefined) {
        answered++;
        if (quizAnswers[k] === q.correctIndex) correct++;
      }
    }
    return { answered, correct };
  }, [currentQuizSet, quizAnswers]);

  const rcScore = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of activePassage.questions) {
      if (rcAnswers[q.id] !== undefined) {
        answered++;
        if (rcAnswers[q.id] === q.answer) correct++;
      }
    }
    return { answered, correct };
  }, [activePassage, rcAnswers]);

  // Global search across all English content
  const searchHits = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];
    for (const w of vocabWords) {
      if (
        w.word.toLowerCase().includes(q) ||
        w.hindiMeaning.toLowerCase().includes(q) ||
        w.definition.toLowerCase().includes(q) ||
        w.synonyms.some((s) => s.toLowerCase().includes(q))
      ) {
        hits.push({
          id: w.id,
          title: `${w.word} (${w.pronunciationHi})`,
          subtitle: `${w.hindiMeaning} — ${w.definition}`,
          kind: "Word",
          href: `/english/dictionary/${w.slug || getWordSlug(w.word)}`,
        });
      }
    }
    for (const item of activeIdioms) {
      if (item.idiom.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q) || item.hindi.toLowerCase().includes(q)) {
        hits.push({ id: `id-${item.idiom}`, title: item.idiom, subtitle: `${item.meaning} · ${item.hindi}`, kind: "Idiom", sectionId: "reference-lists" });
      }
    }
    for (const item of activeOws) {
      if (item.term.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q) || item.hindi.toLowerCase().includes(q)) {
        hits.push({ id: `ows-${item.term}`, title: item.term, subtitle: `${item.meaning} · ${item.hindi}`, kind: "OWS", sectionId: "reference-lists" });
      }
    }
    for (const item of activePhrasals) {
      if (item.verb.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q)) {
        hits.push({ id: `pv-${item.verb}`, title: item.verb, subtitle: `${item.meaning} · ${item.hindi}`, kind: "Phrasal", sectionId: "reference-lists" });
      }
    }
    for (const p of activePairs) {
      if (p.wordA.toLowerCase().includes(q) || p.wordB.toLowerCase().includes(q)) {
        hits.push({ id: `cp-${p.wordA}`, title: `${p.wordA} vs ${p.wordB}`, subtitle: `${p.hindiA} | ${p.hindiB}`, kind: "Pair", sectionId: "reference-lists" });
      }
    }
    for (const r of activeRules) {
      if (r.title.toLowerCase().includes(q) || r.rule.toLowerCase().includes(q)) {
        hits.push({ id: `gr-${r.title}`, title: r.title, subtitle: r.hindiTip, kind: "Rule", sectionId: "reference-lists" });
      }
    }
    for (const b of englishBlogs) {
      if (b.title.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q)) {
        hits.push({ id: `bg-${b.slug}`, title: b.title, subtitle: b.excerpt, kind: "Guide", href: `/blog/${b.slug}` });
      }
    }
    return hits.slice(0, 10);
  }, [searchQuery, englishBlogs, vocabWords, activeIdioms, activeOws, activePhrasals, activePairs, activeRules]);

  // Filtered reference lists
  const filteredIdioms = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    return activeIdioms.filter(
      (i) =>
        (idiomCat === "All" || i.category === idiomCat) &&
        (!q || i.idiom.toLowerCase().includes(q) || i.meaning.toLowerCase().includes(q) || i.hindi.toLowerCase().includes(q))
    );
  }, [idiomCat, listFilter, activeIdioms]);

  const filteredOws = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    return activeOws.filter(
      (o) =>
        (owsCat === "All" || o.category === owsCat) &&
        (!q || o.term.toLowerCase().includes(q) || o.meaning.toLowerCase().includes(q) || o.hindi.toLowerCase().includes(q))
    );
  }, [owsCat, listFilter, activeOws]);

  const filteredPhrasals = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    return activePhrasals.filter(
      (p) =>
        (phrasalRoot === "All" || p.root === phrasalRoot) &&
        (!q || p.verb.toLowerCase().includes(q) || p.meaning.toLowerCase().includes(q) || p.hindi.toLowerCase().includes(q))
    );
  }, [phrasalRoot, listFilter, activePhrasals]);

  const filteredTopics = useMemo(
    () => (topicKindFilter === "All" ? topics : topics.filter((t) => t.kind === topicKindFilter)),
    [topics, topicKindFilter]
  );

  // Render interactive paragraph with clickable highlighted vocabulary words
  const renderInteractiveParagraph = (text: string, pIdx: number) => {
    const wordsMap = new Map((activePassage.vocabWords || []).map((w) => [w.word.toLowerCase(), w]));
    const keys = [...wordsMap.keys()].sort((a, b) => b.length - a.length);
    if (!keys.length) return <p key={pIdx}>{text}</p>;
    const re = new RegExp(`\\b(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi");
    const parts = text.split(re);
    return (
      <p key={pIdx} className={`${readerFontLarge ? "text-base sm:text-lg leading-8" : "text-sm sm:text-[15.5px] leading-7"} text-slate-800`}>
        {parts.map((part, idx) => {
          const hit = wordsMap.get(part.toLowerCase());
          if (!hit) return <React.Fragment key={idx}>{part}</React.Fragment>;
          const active = selectedWordPopup?.word.toLowerCase() === hit.word.toLowerCase();
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedWordPopup(hit)}
              className={`inline font-bold px-1 py-0.5 rounded-md border-b-2 transition-all cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white border-indigo-800"
                  : "bg-indigo-50 text-indigo-800 border-indigo-400 hover:bg-indigo-100"
              }`}
              title={`Tap for Hindi meaning of "${hit.word}"`}
            >
              {part}
            </button>
          );
        })}
      </p>
    );
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const unmasteredCount = savedItems.filter((s) => !s.mastered).length;

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-slate-900 pb-20 md:pb-16 font-sans">
      {/* Subtle audio notice */}
      {audioMsg && (
        <div className="fixed top-20 right-4 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold shadow-xl">
          {audioMsg}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 1. HERO (Vocab24-inspired Indigo → Violet gradient)        */}
      {/* ══════════════════════════════════════════════════════════ */}
      {uiConfig.announcement.enabled && uiConfig.announcement.text && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2 text-center text-xs font-black flex items-center justify-center gap-2 flex-wrap">
          <span>{uiConfig.announcement.text}</span>
          {uiConfig.announcement.linkLabel && uiConfig.announcement.linkHref && (
            <Link href={uiConfig.announcement.linkHref} className="underline underline-offset-2 hover:text-indigo-900">
              {uiConfig.announcement.linkLabel} →
            </Link>
          )}
        </div>
      )}
      <section className={`relative overflow-hidden bg-gradient-to-br ${heroGradient} text-white pt-10 pb-16 sm:pt-12 sm:pb-20 px-4 sm:px-6`}>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="relative max-w-6xl mx-auto">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-bold text-indigo-200 mb-5">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white">English</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy + Search */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-black tracking-wide">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{uiConfig.hero.badge}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
                {uiConfig.hero.titlePrefix}{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300">
                  {uiConfig.hero.titleHighlight}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-indigo-100 max-w-xl leading-relaxed font-medium">
                {uiConfig.hero.subtitle}
              </p>

              {/* Pill Search Bar */}
              <div className="relative max-w-xl">
                <div className="flex items-center bg-white rounded-full p-1.5 pl-4 shadow-xl ring-4 ring-white/15">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={uiConfig.hero.searchPlaceholder}
                    className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (searchHits[0]?.sectionId) scrollToSection(searchHits[0].sectionId);
                    }}
                    className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-colors shrink-0 cursor-pointer"
                  >
                    Search
                  </button>
                </div>

                {/* Live Search Dropdown */}
                {searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-30 max-h-80 overflow-y-auto">
                    {searchHits.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 font-semibold text-center">
                        No match found for &ldquo;{searchQuery}&rdquo;. Try <b>Abate</b>, <b>Altruist</b>, or <b>Red tape</b>.
                      </div>
                    ) : (
                      searchHits.map((hit) =>
                        hit.href ? (
                          <Link
                            key={hit.id}
                            href={hit.href}
                            className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-indigo-50 border-b border-slate-100 last:border-b-0 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-black text-slate-900 truncate">{hit.title}</div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">{hit.subtitle}</div>
                            </div>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 shrink-0">
                              {hit.kind}
                            </span>
                          </Link>
                        ) : (
                          <button
                            key={hit.id}
                            type="button"
                            onClick={() => {
                              if (hit.sectionId) scrollToSection(hit.sectionId);
                              setSearchQuery("");
                            }}
                            className="w-full text-left flex items-start justify-between gap-3 px-4 py-3 hover:bg-indigo-50 border-b border-slate-100 last:border-b-0 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-black text-slate-900 truncate">{hit.title}</div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">{hit.subtitle}</div>
                            </div>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                              {hit.kind}
                            </span>
                          </button>
                        )
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Trending chips */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="text-indigo-200">Trending:</span>
                {trendingChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSearchQuery(chip)}
                    className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Floating Word of the Day Card */}
            <div className="lg:col-span-5">
              <div className="bg-white text-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-indigo-100 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 text-amber-500" /> Word of the Day
                  </span>
                  <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {wordOfDay.examTag}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      {wordOfDay.word}
                    </h2>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">
                      {wordOfDay.pos} · {wordOfDay.pronunciationHi} · <span className="font-mono">{wordOfDay.ipa}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakWord(wordOfDay.word, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer"
                      title="Listen pronunciation"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleSave({
                          id: wordOfDay.id,
                          label: wordOfDay.word,
                          hindi: wordOfDay.hindiMeaning,
                          kind: "Word",
                          detail: wordOfDay.definition,
                        })
                      }
                      className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                        savedIdSet.has(wordOfDay.id)
                          ? "bg-amber-50 border-amber-300 text-amber-600"
                          : "bg-slate-50 border-slate-200 text-slate-500 hover:text-indigo-600"
                      }`}
                      title="Save for Day 1/3/7 revision"
                    >
                      {savedIdSet.has(wordOfDay.id) ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-indigo-50/80 border border-indigo-100 p-3 space-y-1">
                  <div className="text-sm font-black text-indigo-900">{wordOfDay.hindiMeaning}</div>
                  <p className="text-xs text-slate-700 font-medium">{wordOfDay.definition}</p>
                </div>

                <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-3 text-xs text-amber-950 font-semibold">
                  <span className="font-black text-amber-800">Memory Trick:</span> {wordOfDay.hinglishTrick}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {wordOfDay.synonyms.slice(0, 3).map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ≈ {s}
                      </span>
                    ))}
                    {wordOfDay.antonyms.slice(0, 2).map((a) => (
                      <span key={a} className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        ≠ {a}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={`/english/dictionary/${wordOfDay.slug || getWordSlug(wordOfDay.word)}`}
                    className="text-[11px] font-black text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                  >
                    Full Page <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 2. FLOATING 4-METRIC TRUST BAR (Real DB counts)            */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-white rounded-3xl p-4 sm:p-5 shadow-lg border border-slate-200">
          {[
            { num: `${totalQuestions.toLocaleString("en-IN")}+`, label: "Active English PYQs & MCQs", color: "text-indigo-700" },
            { num: `${topics.length}`, label: "Topic-Wise Practice Banks", color: "text-emerald-700" },
            { num: `${englishBlogs.length || 16}`, label: "Grammar & Vocab Master Guides", color: "text-amber-700" },
            { num: "100% Free", label: "Zero Login · Hindi + English", color: "text-purple-700" },
          ].map((m) => (
            <div key={m.label} className="px-3 py-2 text-center border-r last:border-r-0 border-slate-100">
              <div className={`text-xl sm:text-2xl font-black ${m.color}`}>{m.num}</div>
              <div className="text-[11px] font-bold text-slate-500 mt-0.5">{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 3. STICKY QUICK-NAV BAR                                    */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div className="sticky top-[64px] z-20 mt-6 bg-[#F6F7FB]/95 backdrop-blur border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/vocab"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Daily Vocab Hub</span>
            </Link>
            {[
              { id: "today-words", label: "Today's Words" },
              { id: "editorial-rc", label: "Editorial & RC" },
              { id: "live-quiz", label: "5-Q Live Quiz" },
              { id: "reference-lists", label: "Idioms · OWS · Rules" },
              { id: "exam-topics", label: "Topic Banks" },
              { id: "grammar-guides", label: "Grammar Guides" },
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => scrollToSection(nav.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap text-slate-700 bg-white border border-slate-200 hover:border-indigo-400 hover:text-indigo-700 transition-colors cursor-pointer"
              >
                {nav.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSavedOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#120F2D] hover:bg-indigo-950 text-amber-300 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>Saved ({savedItems.length})</span>
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 mt-8">
        {/* Daily 15-Min Goal Progress Strip */}
        {(() => {
          const rcDone = rcScore.answered > 0;
          const qzDone = quizScore.answered > 0;
          const doneCount = (goalWordsDone ? 1 : 0) + (rcDone ? 1 : 0) + (qzDone ? 1 : 0);
          return (
            <div className="rounded-2xl bg-white border border-slate-200 px-4 sm:px-5 py-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${doneCount === 3 ? "bg-emerald-600 text-white" : "bg-indigo-50 text-indigo-700"}`}>
                  {doneCount}/3
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">
                    {doneCount === 3 ? "Today's 15-Min English Goal Complete!" : "Today's 15-Min English Goal"}
                  </div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    Complete all 3 quick steps daily to lock in vocab &amp; RC speed.
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
                <button
                  type="button"
                  onClick={() => {
                    markWordsDone();
                    scrollToSection("today-words");
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border cursor-pointer ${goalWordsDone ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400"}`}
                >
                  {goalWordsDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  1. Words
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("editorial-rc")}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border cursor-pointer ${rcDone ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400"}`}
                >
                  {rcDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  2. Editorial RC
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("live-quiz")}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border cursor-pointer ${qzDone ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400"}`}
                >
                  {qzDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  3. 5-Q Quiz
                </button>
              </div>
            </div>
          );
        })()}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 4. TODAY ON SSCZONE ENGLISH (60/40 Split)                  */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.todayWords && <section id="today-words" className="scroll-mt-32 space-y-5">
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                  Fresh Daily Vocabulary
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                  {uiConfig.headings.todayWordsTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">{uiConfig.headings.todayWordsSubtitle}</p>
              </div>
              <Link
                href="/vocab"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-colors shrink-0 self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Open Daily Vocab Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {/* Compact Vocab Hub Cross-Link Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-amber-50 border border-indigo-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-700 font-semibold">
                <strong className="text-indigo-900 font-black">Looking for the full Vocabulary Workspace?</strong> Explore Illustrated Words, Idioms, One-Word Substitution, Synonyms/Antonyms, 3D Flashcards, Quiz &amp; Saved Revision.
              </div>
              <Link
                href="/vocab"
                className="text-xs font-black text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span>Go to /vocab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {/* Day Strip (unclipped, wraps cleanly on narrow screens) */}
            <div className="flex flex-wrap items-center gap-2">
              {DAY_LABELS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    setActiveDay(idx);
                    updateUrlSearchParams({ day: idx === 0 ? null : String(idx) });
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                    activeDay === idx
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 60%: Vocab Cards Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dayWords.map((w) => {
                const isSaved = savedIdSet.has(w.id);
                const wordSlug = w.slug || getWordSlug(w.word);
                return (
                  <div
                    key={w.id}
                    className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    {/* Illustrated 16:9 Flashcard Top */}
                    {w.imageUrl ? (
                      <Link href={`/english/dictionary/${wordSlug}`} className="block aspect-video w-full overflow-hidden bg-indigo-50">
                        <img
                          src={w.imageUrl}
                          alt={`${w.word} vocabulary illustration`}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </Link>
                    ) : (
                      <Link
                        href={`/english/dictionary/${wordSlug}`}
                        className="aspect-[16/7] w-full bg-gradient-to-br from-indigo-50 via-purple-50 to-amber-50 px-4 flex flex-col items-center justify-center text-center border-b border-slate-100"
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest text-indigo-500">
                          Illustrated Card · {w.examTag}
                        </span>
                        <span className="text-xl font-black text-slate-900">{w.word}</span>
                      </Link>
                    )}

                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/english/dictionary/${wordSlug}`} className="text-lg font-black text-slate-900 hover:text-indigo-700 leading-tight truncate">
                            {w.word}
                          </Link>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => speakWord(w.word, false)}
                              className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                              title="Listen"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => speakWord(w.word, true)}
                              className="px-1.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-[10px] font-black cursor-pointer"
                              title="Listen slowly"
                            >
                              0.6x
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                markWordsDone();
                                toggleSave({
                                  id: w.id,
                                  label: w.word,
                                  hindi: w.hindiMeaning,
                                  kind: "Word",
                                  detail: w.definition,
                                });
                              }}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                isSaved
                                  ? "bg-amber-50 border-amber-300 text-amber-600"
                                  : "bg-white border-slate-200 text-slate-400 hover:text-indigo-600"
                              }`}
                              title={isSaved ? "Remove from Saved" : "Save for revision"}
                            >
                              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold text-slate-500">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {w.pos}
                          </span>
                          <span>{w.pronunciationHi}</span>
                          <span className="font-mono text-[10px] text-slate-400">{w.ipa}</span>
                        </div>
                      </div>

                      <div className="text-xs font-black text-indigo-800 bg-indigo-50/70 rounded-xl px-3 py-2 border border-indigo-100">
                        {w.hindiMeaning}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{w.definition}</p>

                      <div className="text-[11px] text-amber-950 bg-amber-50/90 border border-amber-200/70 rounded-xl px-3 py-2 font-medium">
                        <strong className="text-amber-800">Trick:</strong> {w.hinglishTrick}
                      </div>

                      <p className="text-[11px] italic text-slate-500 border-l-2 border-indigo-200 pl-2.5">
                        &ldquo;{w.example}&rdquo;
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {w.synonyms.slice(0, 2).map((s) => (
                          <span key={s} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            ≈ {s}
                          </span>
                        ))}
                        {w.antonyms.slice(0, 1).map((a) => (
                          <span key={a} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                            ≠ {a}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-black text-slate-400 uppercase truncate">{w.examTag}</span>
                        <Link
                          href={`/english/dictionary/${wordSlug}`}
                          className="text-[11px] font-black text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 shrink-0"
                        >
                          Full Page <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right 40%: Dark Quiz Card + Today's Editorials List */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl bg-gradient-to-br from-[#120F2D] via-[#1E194D] to-[#2E1A7A] text-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-black uppercase">
                    <Zap className="w-3 h-3" /> Free Daily Quiz
                  </span>
                  <span className="text-[11px] font-bold text-indigo-200">Real SSC PYQs</span>
                </div>
                <div>
                  <h3 className="text-xl font-black">Test Today&apos;s English Speed &amp; Accuracy</h3>
                  <p className="text-xs text-indigo-200 mt-1.5 leading-relaxed">
                    Try our instant 5-question inline quiz right below — or jump into the full timed daily quiz and topic-wise PYQ practice.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection("live-quiz")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors cursor-pointer"
                  >
                    <span>Try 5-Q Quick Quiz</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href="/daily-quiz"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-black transition-colors"
                  >
                    <span>Full Daily Quiz</span>
                  </Link>
                </div>
              </div>

              {/* Today's Editorials Card */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Today&apos;s Editorial &amp; RC Passages
                  </h3>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {editorialPassages.length} Free
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {editorialPassages.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPassage(idx, true)}
                      className={`w-full text-left py-3 px-2 -mx-2 rounded-xl transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                        activePassageIdx === idx ? "bg-indigo-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className="text-[10px] font-black text-indigo-600 uppercase">{p.category}</span>
                          <span className="text-[10px] font-semibold text-slate-400">· {p.readTime}</span>
                        </div>
                        <div className="text-xs font-black text-slate-900">{p.title}</div>
                        <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{p.examFit}</div>
                      </div>
                      <span className="text-[10px] font-black px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
                        Read
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>}

        {/* Vocab24-inspired Bento Grid + Exam Cards */}
        {uiConfig.sections.bento && (
          <EnglishBentoGrid
            totalQuestions={totalQuestions}
            topicCount={topics.length}
            blogCount={englishBlogs.length}
            onJump={scrollToSection}
          />
        )}

        {uiConfig.sections.examCards && <ExamEnglishCards onJump={scrollToSection} />}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 5. INTERACTIVE TAP-ANY-WORD EDITORIAL & RC STUDIO          */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.editorialRc && activePassage && (
        <section id="editorial-rc" ref={editorialRef} className="scroll-mt-32 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                Daily Reading Comprehension
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                {uiConfig.headings.editorialTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {uiConfig.headings.editorialSubtitle}
              </p>
            </div>
            <Link
              href="/practice/ssc-comprehension"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shrink-0 self-start sm:self-auto"
            >
              <span>Practice 318+ RC PYQs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Passage selector pills */}
          <div className="flex flex-wrap items-center gap-2">
            {editorialPassages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPassage(idx, false)}
                className={`px-4 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                  activePassageIdx === idx
                    ? "bg-[#120F2D] text-white shadow-md"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-indigo-400"
                }`}
              >
                {idx + 1}. {p.category} ({p.level})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Passage Reader (Left 7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {activePassage.category}
                    </span>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                      {activePassage.level}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">{activePassage.examFit}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900">{activePassage.title}</h3>
                </div>
              </div>

              {/* Reader Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-2xl p-2.5 border border-slate-200">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-800 hover:border-indigo-400 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
                    <span className="font-mono">{formatTimer(timerSeconds)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(0);
                    }}
                    className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                    title="Reset timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setReaderFontLarge((v) => !v)}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-700 hover:border-indigo-400 cursor-pointer"
                  >
                    {readerFontLarge ? "A−" : "A+"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHindiSummary((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                      showHindiSummary
                        ? "bg-amber-400 text-slate-950"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>{showHindiSummary ? "Hide Hindi Summary" : "Hindi Summary"}</span>
                  </button>
                </div>
              </div>

              {/* Passage Paragraphs */}
              <div className="space-y-4">
                {activePassage.paragraphs.map((para, i) => renderInteractiveParagraph(para, i))}
              </div>

              {/* Hindi Summary Box */}
              {showHindiSummary && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
                  <div className="text-[11px] font-black uppercase text-amber-800">Hindi Summary (सरल सार)</div>
                  <p className="text-sm text-amber-950 leading-relaxed font-medium">{activePassage.hindiSummary}</p>
                </div>
              )}

              {/* Tap-Any-Word Inline Popup */}
              {selectedWordPopup ? (
                <div className="rounded-2xl bg-[#120F2D] text-white p-4 sm:p-5 space-y-2.5 shadow-lg">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-black text-amber-300 capitalize">{selectedWordPopup.word}</span>
                        <span className="text-xs text-indigo-200 font-semibold">({selectedWordPopup.pronunciation})</span>
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">{selectedWordPopup.hindi}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakWord(selectedWordPopup.word, false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                        title="Listen"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSave({
                            id: `ed-${selectedWordPopup.word.toLowerCase()}`,
                            label: selectedWordPopup.word,
                            hindi: selectedWordPopup.hindi,
                            kind: "Word",
                            detail: selectedWordPopup.meaning,
                          })
                        }
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer"
                        title="Save word"
                      >
                        {savedIdSet.has(`ed-${selectedWordPopup.word.toLowerCase()}`) ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedWordPopup(null)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-indigo-100">{selectedWordPopup.meaning}</p>
                  <p className="text-xs text-amber-200 font-semibold">Trick: {selectedWordPopup.trick}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                    {selectedWordPopup.synonyms.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">≈ {s}</span>
                    ))}
                    {selectedWordPopup.antonyms.map((a) => (
                      <span key={a} className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">≠ {a}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-black text-slate-500 mr-1">Key Words:</span>
                  {(activePassage.vocabWords || []).map((vw) => (
                    <button
                      key={vw.word}
                      type="button"
                      onClick={() => setSelectedWordPopup(vw)}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                    >
                      {vw.word}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 5 Comprehension MCQs (Right 5 cols) */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">5 Comprehension Questions</h3>
                  <p className="text-[11px] text-slate-500 font-semibold">Instant grading with Hindi hint</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black">
                  Score: {rcScore.correct}/{activePassage.questions.length}
                </span>
              </div>

              <div className="space-y-4 max-h-[680px] overflow-y-auto pr-1 custom-scrollbar">
                {activePassage.questions.map((q, qi) => {
                  const chosen = rcAnswers[q.id];
                  const isAnswered = chosen !== undefined;
                  return (
                    <div key={q.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/50">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                          Q{qi + 1} · {q.type}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 leading-relaxed">{q.question}</p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, oi) => {
                          let cls = "bg-white border-slate-200 text-slate-800 hover:border-indigo-400";
                          if (isAnswered) {
                            if (oi === q.answer) cls = "bg-emerald-50 border-emerald-500 text-emerald-900 font-bold";
                            else if (oi === chosen) cls = "bg-rose-50 border-rose-500 text-rose-900";
                            else cls = "bg-white border-slate-200 text-slate-400";
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={isAnswered}
                              onClick={() => setRcAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-[11.5px] font-semibold flex items-center justify-between gap-2 transition-all ${cls} ${!isAnswered ? "cursor-pointer" : "cursor-default"}`}
                            >
                              <span>
                                <strong className="mr-1.5">{String.fromCharCode(65 + oi)}.</strong>
                                {opt}
                              </span>
                              {isAnswered && oi === q.answer && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              {isAnswered && oi === chosen && oi !== q.answer && <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      {isAnswered && (
                        <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-[11px] space-y-1">
                          <div className="text-slate-700 font-medium">
                            <strong className="text-emerald-700">Why:</strong> {q.explanation}
                          </div>
                          <div className="text-amber-900 font-semibold">
                            <strong>Hint:</strong> {q.hindiHint}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...rcAnswers };
                    for (const q of activePassage.questions) delete next[q.id];
                    setRcAnswers(next);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-indigo-700 cursor-pointer"
                >
                  Reset Passage Quiz
                </button>
                <Link
                  href="/practice/ssc-cloze-test"
                  className="text-xs font-black text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                >
                  <span>860 Cloze Tests</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 6. INSTANT INLINE 5-QUESTION LIVE PYQ QUIZ                 */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.liveQuiz && (
        <section id="live-quiz" className="scroll-mt-32 rounded-3xl bg-gradient-to-br from-[#120F2D] via-[#1B1646] to-[#2B1A72] text-white p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[10px] font-black uppercase">
                <Award className="w-3.5 h-3.5" /> Instant Live Quiz · SSCZone Quiz
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2">
                {uiConfig.headings.quizTitle}
              </h2>
              <p className="text-xs sm:text-sm text-indigo-200 mt-1">
                {uiConfig.headings.quizSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-xs font-black">
                Score: <span className="text-amber-300">{quizScore.correct}/{quizScore.answered}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizPage((p) => p + 1);
                  setQuizAnswers({});
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>New 5 Questions</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuizSet.map((q, idx) => {
              const key = String(q.id);
              const chosen = quizAnswers[key];
              const isAnswered = chosen !== undefined;
              return (
                <div
                  key={key}
                  className={`rounded-2xl bg-white text-slate-900 p-5 space-y-3 shadow-md ${
                    idx === currentQuizSet.length - 1 && currentQuizSet.length % 2 === 1 ? "md:col-span-2" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 uppercase">
                      Q{idx + 1} · {q.topicTitle}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">{q.examTag}</span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">{q.questionText}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => {
                      let cls = "bg-slate-50 border-slate-200 text-slate-800 hover:border-indigo-400";
                      if (isAnswered) {
                        if (oi === q.correctIndex) cls = "bg-emerald-50 border-emerald-500 text-emerald-900 font-bold";
                        else if (oi === chosen) cls = "bg-rose-50 border-rose-500 text-rose-900";
                        else cls = "bg-slate-50 border-slate-200 text-slate-400";
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [key]: oi }))}
                          className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all ${cls} ${!isAnswered ? "cursor-pointer" : "cursor-default"}`}
                        >
                          <span className="truncate whitespace-normal">
                            <strong className="mr-1">{String.fromCharCode(65 + oi)}.</strong>
                            {opt}
                          </span>
                          {isAnswered && oi === q.correctIndex && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          {isAnswered && oi === chosen && oi !== q.correctIndex && <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 text-[11.5px] text-slate-800 leading-relaxed">
                      <strong className="text-emerald-800">Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs">
            <span className="text-indigo-200 font-medium">Want timed exam-hall scoring with countdown?</span>
            <div className="flex flex-wrap gap-2">
              <Link href="/speed-test" className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-black">
                Speed Test (25 Q / 15m)
              </Link>
              <Link href="/daily-quiz" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black">
                Open Daily Quiz →
              </Link>
            </div>
          </div>
        </section>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 7. FREE EXAM REFERENCE LISTS EXPLORER                      */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.referenceLists && (
        <section id="reference-lists" className="scroll-mt-32 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                Free Word Lists &amp; Traps
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                {uiConfig.headings.listsTitle}
              </h2>
            </div>
            <input
              type="text"
              value={listFilter}
              onChange={(e) => setListFilter(e.target.value)}
              placeholder="Filter current list..."
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-hidden w-full sm:w-56"
            />
          </div>

          {/* List Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: "idioms" as const, label: `Idioms & Phrases (${activeIdioms.length})` },
              { id: "ows" as const, label: `One Word Sub (${activeOws.length})` },
              { id: "phrasal" as const, label: `Phrasal Verbs (${activePhrasals.length})` },
              { id: "pairs" as const, label: `Confusing Pairs (${activePairs.length})` },
              { id: "rules" as const, label: `Grammar Traps (${activeRules.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveListTab(tab.id);
                  setListFilter("");
                  updateUrlSearchParams({ list: tab.id === "idioms" ? null : tab.id });
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                  activeListTab === tab.id
                    ? "bg-indigo-600 text-white shadow-md"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-indigo-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Idioms */}
          {activeListTab === "idioms" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {IDIOM_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setIdiomCat(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      idiomCat === cat ? "bg-[#120F2D] text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredIdioms.map((i) => {
                  const sid = `idiom-${i.idiom.toLowerCase().replace(/\s+/g, "-")}`;
                  return (
                    <div key={i.idiom} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-black text-slate-900">{i.idiom}</h3>
                          <button
                            type="button"
                            onClick={() => toggleSave({ id: sid, label: i.idiom, hindi: i.hindi, kind: "Idiom", detail: i.meaning })}
                            className="text-slate-400 hover:text-amber-500 cursor-pointer"
                          >
                            {savedIdSet.has(sid) ? <BookmarkCheck className="w-4 h-4 text-amber-500" /> : <Bookmark className="w-4 h-4" />}
                          </button>
                        </div>
                        <div className="text-xs font-bold text-indigo-700">{i.meaning}</div>
                        <div className="text-xs font-semibold text-slate-700">{i.hindi}</div>
                        <p className="text-[11px] italic text-slate-500">&ldquo;{i.example}&rdquo;</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] font-black text-slate-400">
                        <span>{i.category}</span>
                        <span>{i.examTag}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-right">
                <Link href="/practice/ssc-idioms-and-phrases" className="text-xs font-black text-indigo-600 hover:underline inline-flex items-center gap-1">
                  Practice 762+ Idioms PYQs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* OWS */}
          {activeListTab === "ows" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {OWS_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setOwsCat(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      owsCat === cat ? "bg-[#120F2D] text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredOws.map((o) => {
                  const sid = `ows-${o.term.toLowerCase()}`;
                  return (
                    <div key={o.term} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-black text-slate-900">{o.term}</h3>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => speakWord(o.term)} className="text-indigo-600 hover:text-indigo-800 cursor-pointer">
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSave({ id: sid, label: o.term, hindi: o.hindi, kind: "OWS", detail: o.meaning })}
                              className="text-slate-400 hover:text-amber-500 cursor-pointer"
                            >
                              {savedIdSet.has(sid) ? <BookmarkCheck className="w-4 h-4 text-amber-500" /> : <Bookmark className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                        <div className="text-xs font-bold text-indigo-700">{o.meaning}</div>
                        <div className="text-xs font-semibold text-slate-700">{o.hindi}</div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] font-black text-slate-400">
                        <span>{o.category}</span>
                        <span>{o.examTag}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-right">
                <Link href="/practice/ssc-one-word-substitution" className="text-xs font-black text-indigo-600 hover:underline inline-flex items-center gap-1">
                  Practice 680+ OWS PYQs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* Phrasal Verbs */}
          {activeListTab === "phrasal" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {PHRASAL_ROOTS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPhrasalRoot(r)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      phrasalRoot === r ? "bg-[#120F2D] text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {filteredPhrasals.map((p) => {
                  const sid = `pv-${p.verb.toLowerCase().replace(/\s+/g, "-")}`;
                  return (
                    <div key={p.verb} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-black text-slate-900">{p.verb}</h3>
                        <button
                          type="button"
                          onClick={() => toggleSave({ id: sid, label: p.verb, hindi: p.hindi, kind: "Phrasal", detail: p.meaning })}
                          className="text-slate-400 hover:text-amber-500 cursor-pointer"
                        >
                          {savedIdSet.has(sid) ? <BookmarkCheck className="w-3.5 h-3.5 text-amber-500" /> : <Bookmark className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="text-xs font-bold text-indigo-700">{p.meaning}</div>
                      <div className="text-[11px] font-semibold text-slate-700">{p.hindi}</div>
                      <p className="text-[11px] italic text-slate-500">&ldquo;{p.example}&rdquo;</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confusing Pairs */}
          {activeListTab === "pairs" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activePairs.filter(
                (p) =>
                  !listFilter.trim() ||
                  p.wordA.toLowerCase().includes(listFilter.toLowerCase()) ||
                  p.wordB.toLowerCase().includes(listFilter.toLowerCase())
              ).map((p) => (
                <div key={p.wordA} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-indigo-50/70 p-3 border border-indigo-100">
                      <div className="text-sm font-black text-indigo-900">{p.wordA}</div>
                      <div className="text-[11px] text-slate-700 font-medium mt-0.5">{p.meaningA}</div>
                      <div className="text-[11px] font-bold text-indigo-700 mt-0.5">{p.hindiA}</div>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 p-3 border border-amber-100">
                      <div className="text-sm font-black text-amber-900">{p.wordB}</div>
                      <div className="text-[11px] text-slate-700 font-medium mt-0.5">{p.meaningB}</div>
                      <div className="text-[11px] font-bold text-amber-800 mt-0.5">{p.hindiB}</div>
                    </div>
                  </div>
                  <p className="text-[11px] italic text-slate-600">Example: &ldquo;{p.example}&rdquo;</p>
                </div>
              ))}
            </div>
          )}

          {/* Grammar Traps */}
          {activeListTab === "rules" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeRules.map((r) => (
                <div key={r.title} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
                  <h3 className="text-sm font-black text-slate-900">{r.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{r.rule}</p>
                  <div className="space-y-1.5 text-xs">
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-rose-900 font-semibold">
                      ✗ {r.wrong}
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-900 font-semibold">
                      ✓ {r.right}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-bold text-amber-800">Tip: {r.hindiTip}</span>
                    <Link href={`/blog/${r.blogSlug}`} className="text-[11px] font-black text-indigo-600 hover:underline shrink-0">
                      Full Guide →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}

        {uiConfig.sections.freeWordLists && (
          <FreeWordListsGrid
            vocabCount={vocabWords.length}
            idiomCount={activeIdioms.length}
            owsCount={activeOws.length}
            phrasalCount={activePhrasals.length}
            pairCount={activePairs.length}
            ruleCount={activeRules.length}
            onOpenList={(tab, sectionId) => {
              setActiveListTab(tab);
              setListFilter("");
              updateUrlSearchParams({ list: tab === "idioms" ? null : tab });
              scrollToSection(sectionId || "reference-lists");
            }}
          />
        )}

        {uiConfig.sections.mostSearched && <MostSearchedWordsSection words={vocabWords} />}

        {uiConfig.sections.habitTimeline && <DailyHabitTimeline onJump={scrollToSection} />}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 8. EXAM ENGLISH TOPIC BANKS (LIVE SUPABASE COUNTS!)        */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.topicBanks && (
        <section id="exam-topics" className="scroll-mt-32 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                Real PYQ Weightage
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                {uiConfig.headings.topicBanksTitle} ({totalQuestions.toLocaleString("en-IN")}+ Qs)
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {(["All", "Vocab", "Grammar", "Comprehension"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTopicKindFilter(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-black cursor-pointer ${
                    topicKindFilter === k
                      ? "bg-[#120F2D] text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTopics.map((t) => {
              const badgeColor =
                t.kind === "Comprehension"
                  ? "bg-purple-50 text-purple-700 border-purple-200"
                  : t.kind === "Grammar"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200";
              return (
                <Link
                  key={t.id}
                  href={`/practice/${t.slug}`}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${badgeColor}`}>
                        {t.kind}
                      </span>
                      <span className="text-[11px] font-black text-indigo-700">{t.avgPerPaper} / paper</span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {t.title}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">{t.weightageNote}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-black">
                    <span className="text-slate-700">{t.questionCount.toLocaleString("en-IN")} Active MCQs</span>
                    <span className="text-indigo-600 inline-flex items-center gap-1">
                      Practice <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
            {topicKindFilter === "All" && filteredTopics.length % 3 === 1 && (
              <>
                <Link
                  href="/speed-test"
                  className="rounded-2xl p-5 bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 inline-block">
                      Mixed Practice
                    </span>
                    <h3 className="text-base font-black">25-Q Rapid Speed Test</h3>
                    <p className="text-xs text-indigo-100 font-medium">15-minute mixed exam practice across vocab &amp; grammar.</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/15 text-xs font-black text-amber-300">
                    <span>Timed CBT Mode</span>
                    <span className="inline-flex items-center gap-1">
                      Start <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
                <Link
                  href="/papers"
                  className="rounded-2xl p-5 bg-[#120F2D] text-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-300/30 inline-block">
                      Full Papers
                    </span>
                    <h3 className="text-base font-black">Previous Year Shift Papers</h3>
                    <p className="text-xs text-indigo-200 font-medium">Attempt real SSC CGL, CHSL &amp; CPO English sections.</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-black text-amber-300">
                    <span>190+ Active Papers</span>
                    <span className="inline-flex items-center gap-1">
                      Browse <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              </>
            )}
          </div>
        </section>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 9. ALL 16 PUBLISHED GRAMMAR & VOCAB MASTER GUIDES          */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.grammarGuides && englishBlogs.length > 0 && (
          <section id="grammar-guides" className="scroll-mt-32 space-y-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                  Complete Chapter Notes
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                  {uiConfig.headings.guidesTitle} ({englishBlogs.length})
                </h2>
              </div>
              <Link href="/blog" className="text-xs font-black text-indigo-600 hover:underline shrink-0">
                All Blogs →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {englishBlogs.map((b) => (
                <Link
                  key={b.slug}
                  href={`/blog/${b.slug}`}
                  className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between gap-2 group"
                >
                  <div>
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-2">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-indigo-700 leading-snug">
                      {b.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{b.excerpt}</p>
                  </div>
                  <span className="text-[11px] font-black text-indigo-600 inline-flex items-center gap-1 pt-1">
                    Read Guide <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 10. FAQ ACCORDION                                          */}
        {/* ══════════════════════════════════════════════════════════ */}
        {uiConfig.sections.faqs && (
        <section className="max-w-4xl mx-auto space-y-5">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black uppercase">
              <HelpCircle className="w-3.5 h-3.5" /> FAQ
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-2">
              {uiConfig.headings.faqTitle}
            </h2>
          </div>
          <div className="space-y-2.5">
            {activeFaqs.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-xs sm:text-sm font-black text-slate-900 hover:text-indigo-700 cursor-pointer"
                  >
                    <span>{f.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180 text-indigo-600" : ""}`} />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {f.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* Bottom Ecosystem Strip */}
        {uiConfig.sections.bottomCta && (
        <section className="rounded-3xl bg-[#120F2D] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Keep Practicing on SSCZone
            </span>
            <h3 className="text-xl sm:text-2xl font-black">
              {uiConfig.bottomCta.title}
            </h3>
            <p className="text-xs text-indigo-200 max-w-xl">
              {uiConfig.bottomCta.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href={uiConfig.bottomCta.buttonHref || "/english/dictionary"} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black">
              {uiConfig.bottomCta.buttonLabel || "Open A–Z Dictionary"}
            </Link>
            <Link href="/papers" className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-black">
              PYQ Papers
            </Link>
          </div>
        </section>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* SAVED REVISION NOTEBOOK DRAWER (Day 1/3/7 Spaced Revision) */}
      {/* ══════════════════════════════════════════════════════════ */}
      {savedOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="p-5 bg-[#120F2D] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">Saved Revision Notebook</h3>
                <p className="text-[11px] text-indigo-200">
                  {unmasteredCount} pending · Revise on Day 1, Day 3 &amp; Day 7
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSavedOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedItems.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500 space-y-2">
                  <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-700">No saved words yet</p>
                  <p>Tap the bookmark icon on any word, idiom, OWS, or editorial term to build your private revision list.</p>
                </div>
              ) : (
                savedItems.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-3.5 space-y-1.5 ${
                      s.mastered ? "bg-emerald-50/50 border-emerald-200" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-900">{s.label}</span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            {s.kind}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-indigo-700 mt-0.5">{s.hindi}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleMastered(s.id)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            s.mastered
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-emerald-600"
                          }`}
                          title="Mark mastered"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => persistSaved(savedItems.filter((x) => x.id !== s.id))}
                          className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">{s.detail}</p>
                    <div className="text-[10px] text-slate-400 font-semibold">Saved: {s.savedAt}</div>
                  </div>
                ))
              )}
            </div>

            {savedItems.length > 0 && (
              <div className="p-4 border-t border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
                <span className="text-[11px] font-semibold text-slate-500">Stored privately in your browser</span>
                <button
                  type="button"
                  onClick={() => persistSaved([])}
                  className="text-xs font-black text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
