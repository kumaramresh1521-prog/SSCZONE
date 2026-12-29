"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  Layers,
  Lightbulb,
  MessageSquare,
  Repeat,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Volume2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import AdBanner from "@/components/AdBanner";
import type {
  VocabConfig,
  VocabDailyQuizItem,
  VocabDailyQuizSet,
  VocabExploreTab,
  VocabItem,
  VocabTabIcon,
  VocabType,
} from "@/lib/vocab-store";
import { getVocabTabHref, STATIC_VOCAB_ROUTES } from "@/lib/vocab-routes";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";

type ViewMode = "hub" | "list" | "flashcard" | "quiz";
type RecallStatus = "again" | "hard" | "know";
type DeckFilter = "all" | VocabType | "saved" | "review";

const SAVED_KEY = "ssczone_saved_vocab_v1";
const RECALL_KEY = "ssczone_vocab_recall_v1";

const DEFAULT_TABS: VocabExploreTab[] = [
  { id: "tab_words", title: "Today's Words", subtitle: "Visual cards with Hindi", action: "word", accentColor: "#4F46E5", icon: "book", enabled: true, order: 0 },
  { id: "tab_idioms", title: "Idioms & Phrases", subtitle: "High-yield SSC idioms", action: "idiom", accentColor: "#D97706", icon: "message", enabled: true, order: 1 },
  { id: "tab_ows", title: "One-Word Sub.", subtitle: "Exam repeated terms", action: "ows", accentColor: "#0284C7", icon: "sparkles", enabled: true, order: 2 },
  { id: "tab_syn_ant", title: "Syn & Antonyms", subtitle: "Word pairs & tricks", action: "syn_ant", accentColor: "#059669", icon: "repeat", enabled: true, order: 3 },
  { id: "tab_flashcards", title: "Flashcards", subtitle: "3D flip & recall deck", action: "flashcards", accentColor: "#7C3AED", icon: "layers", enabled: true, order: 4 },
  { id: "tab_quiz", title: "Vocab Quiz", subtitle: "SSC pattern +2 / -0.5", action: "quiz", accentColor: "#E11D48", icon: "quiz", enabled: true, order: 5 },
];

function getIcon(icon: VocabTabIcon) {
  switch (icon) {
    case "message": return MessageSquare;
    case "sparkles": return Sparkles;
    case "repeat": return Repeat;
    case "layers": return Layers;
    case "quiz": return HelpCircle;
    case "star": return Star;
    case "zap": return Zap;
    case "bookmark": return Bookmark;
    case "target": return Target;
    default: return BookOpen;
  }
}

function typeBadge(t: VocabType) {
  if (t === "word") return { label: "Word", cls: "bg-indigo-50 text-indigo-700 border-indigo-200", accent: "#4F46E5" };
  if (t === "idiom") return { label: "Idiom", cls: "bg-amber-50 text-amber-700 border-amber-200", accent: "#D97706" };
  if (t === "ows") return { label: "One Word", cls: "bg-sky-50 text-sky-700 border-sky-200", accent: "#0284C7" };
  return { label: "Syn / Ant", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", accent: "#059669" };
}

function speakWord(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch {}
}

function parseSynAnt(item: VocabItem) {
  const syns = Array.isArray(item.synonyms) ? item.synonyms.filter(Boolean) : [];
  const ants = Array.isArray(item.antonyms) ? item.antonyms.filter(Boolean) : [];
  const notes: string[] = [];
  if (syns.length === 0 && ants.length === 0 && item.extra) {
    for (const part of item.extra.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean)) {
      const sm = part.match(/^(?:syn|synonyms?)\s*:\s*(.+)$/i);
      if (sm) { sm[1].split(",").forEach((s) => s.trim() && syns.push(s.trim())); continue; }
      const am = part.match(/^(?:ant|antonyms?)\s*:\s*(.+)$/i);
      if (am) { am[1].split(",").forEach((s) => s.trim() && ants.push(s.trim())); continue; }
      notes.push(part);
    }
  }
  return { syns, ants, notes };
}

function extractRcParts(q: VocabDailyQuizItem): {
  passage: string;
  passageTitle: string;
  passageSource: string;
  prompt: string;
} {
  const raw = String(q.question || "");
  const structuredPassage = String(q.passage || "").trim();
  const structuredTitle = String(q.passage_title || "").trim();
  const structuredSource = String(q.passage_source || "").trim();

  const mDash = raw.match(
    /^\s*(?:PASSAGE|Comprehension)(?:\s*\(([^)]*)\))?\s*:\s*([\s\S]+?)\n+\s*---+\s*\n+([\s\S]+)$/i
  );
  if (mDash) {
    const meta = String(mDash[1] || "").trim();
    const quoted = meta.match(/^["“]([^"”]+)["”]\s*(?:[—–-]\s*(.+))?$/);
    return {
      passage: structuredPassage || String(mDash[2] || "").trim(),
      passageTitle: structuredTitle || (quoted ? quoted[1].trim() : meta),
      passageSource: structuredSource || (quoted && quoted[2] ? quoted[2].trim() : ""),
      prompt: String(mDash[3] || "").trim(),
    };
  }

  // Pattern 1: Passage ("Title" — Source-inspired Editorial): <text>  |  Question: <q>
  // or with newline breaks
  const m = raw.match(
    /^\s*Passage\s*(?:\(([^)]*)\))?\s*:\s*([\s\S]*?)\s*(?:\||\r?\n\r?\n)\s*Question\s*:\s*([\s\S]+)$/i
  );
  if (m) {
    const meta = String(m[1] || "").trim();
    const quoted = meta.match(/^["“]([^"”]+)["”]\s*(?:[—–-]\s*(.+))?$/);
    const title = structuredTitle || (quoted ? quoted[1].trim() : meta);
    const source = structuredSource || (quoted && quoted[2] ? quoted[2].trim() : "");
    const passage = structuredPassage || String(m[2] || "").trim();
    const prompt = String(m[3] || "").trim();
    return { passage, passageTitle: title, passageSource: source, prompt };
  }

  if (structuredPassage) {
    return {
      passage: structuredPassage,
      passageTitle: structuredTitle,
      passageSource: structuredSource,
      prompt: raw.trim(),
    };
  }

  return { passage: "", passageTitle: "", passageSource: "", prompt: raw };
}

export default function VocabClient({
  items: initialItems,
  config,
  dailyQuizItems = [],
  dailyQuizSets = [],
  rotationMeta,
  initialView = "hub",
  initialListFilter,
  initialRouteSlug,
  initialFullLoaded = false,
}: {
  items: VocabItem[];
  config?: VocabConfig;
  dailyQuizItems?: VocabDailyQuizItem[];
  dailyQuizSets?: VocabDailyQuizSet[];
  rotationMeta?: {
    dateKey: string;
    isRotated: boolean;
    totalMaster: number;
    countsByType: Record<VocabType, number>;
  };
  initialView?: ViewMode;
  initialListFilter?: { kind: "type" | "custom" | "saved" | "review"; value: string; title: string };
  initialRouteSlug?: string;
  initialFullLoaded?: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState<VocabItem[]>(initialItems);
  const [fullLoaded, setFullLoaded] = useState(
    initialFullLoaded || !rotationMeta || initialItems.length >= rotationMeta.totalMaster
  );
  const [loadingFull, setLoadingFull] = useState(false);
  const [embed, setEmbed] = useState(false);
  const [view, setView] = useState<ViewMode>(initialView);
  const [listFilter, setListFilter] = useState<{ kind: "type" | "custom" | "saved" | "review"; value: string; title: string }>(
    initialListFilter || {
      kind: "type",
      value: "word",
      title: "Today's Words",
    }
  );
  const [savedCatFilter, setSavedCatFilter] = useState<"all" | VocabType>("all");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [recall, setRecall] = useState<Record<string, RecallStatus>>({});
  const [openTricks, setOpenTricks] = useState<Record<string, boolean>>({});
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  // Flashcard state
  const [deckFilter, setDeckFilter] = useState<DeckFilter>(
    (config?.flashcards?.defaultDeck as DeckFilter) || "all"
  );
  const [deckIdx, setDeckIdx] = useState(0);
  const [deckFlipped, setDeckFlipped] = useState(false);
  const [deckOrder, setDeckOrder] = useState<string[]>([]);

  // Quiz state
  const normalizedQuizSets = useMemo<VocabDailyQuizSet[]>(() => {
    if (Array.isArray(dailyQuizSets) && dailyQuizSets.length > 0) {
      return dailyQuizSets.filter((s) => s && Array.isArray(s.questions) && s.questions.length > 0);
    }
    if (Array.isArray(dailyQuizItems) && dailyQuizItems.length > 0) {
      const firstRc = dailyQuizItems.find((x) => x.passage_title || x.passage);
      return [
        {
          id: "latest",
          title: `Quiz 1 · ${dailyQuizItems[0]?.date || "Latest"}`,
          date: dailyQuizItems[0]?.date || "",
          passage_title: firstRc?.passage_title || "",
          passage_source: firstRc?.passage_source || "",
          questionCount: dailyQuizItems.length,
          rcCount: dailyQuizItems.filter((x) => x.topic === "Reading Comprehension" || Boolean(x.passage)).length,
          questions: dailyQuizItems,
        },
      ];
    }
    return [];
  }, [dailyQuizSets, dailyQuizItems]);

  const [activeQuizSetId, setActiveQuizSetId] = useState<string>("");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("embed") === "app") setEmbed(true);
      const urlDeck = sp.get("deck") as DeckFilter | null;
      if (
        urlDeck &&
        ["all", "word", "idiom", "ows", "syn_ant", "saved", "review"].includes(urlDeck)
      ) {
        setDeckFilter(urlDeck);
      }
      const urlCat = sp.get("cat") as ("all" | VocabType) | null;
      if (urlCat && ["all", "word", "idiom", "ows", "syn_ant"].includes(urlCat)) {
        setSavedCatFilter(urlCat);
      }
      const urlQ = sp.get("q");
      if (urlQ) setQuery(urlQ);
      const urlSet = sp.get("set");
      if (urlSet) setActiveQuizSetId(urlSet);

      // Legacy ?tab=... links forward cleanly to dedicated chapter URLs
      const legacyTab = sp.get("tab");
      if (!initialRouteSlug && legacyTab) {
        const legacyMap: Record<string, string> = {
          word: "words",
          words: "words",
          idiom: "idioms",
          idioms: "idioms",
          ows: "one-word-substitution",
          syn_ant: "synonyms-antonyms",
          flashcard: "flashcards",
          flashcards: "flashcards",
          quiz: "quiz",
          saved: "saved",
        };
        const targetSlug = legacyMap[legacyTab.toLowerCase()];
        if (targetSlug) {
          const suffix = sp.get("embed") === "app" ? "?embed=app" : "";
          router.replace(`/vocab/${targetSlug}${suffix}`);
        }
      }

      const rs = localStorage.getItem(SAVED_KEY);
      if (rs) {
        const p = JSON.parse(rs);
        if (Array.isArray(p)) setSaved(p);
      }
      const rr = localStorage.getItem(RECALL_KEY);
      if (rr) {
        const p = JSON.parse(rr);
        if (p && typeof p === "object") setRecall(p);
      }
    } catch {}
  }, [initialRouteSlug, router]);

  useEffect(() => {
    const onPopState = () => {
      const nextDeck = getUrlSearchParam("deck") as DeckFilter;
      if (nextDeck && ["all", "word", "idiom", "ows", "syn_ant", "saved", "review"].includes(nextDeck)) {
        setDeckFilter(nextDeck);
        setDeckIdx(0);
        setDeckFlipped(false);
      } else if (initialView === "flashcard") {
        setDeckFilter((config?.flashcards?.defaultDeck as DeckFilter) || "all");
      }
      const nextCat = getUrlSearchParam("cat") as "all" | VocabType;
      if (nextCat && ["all", "word", "idiom", "ows", "syn_ant"].includes(nextCat)) {
        setSavedCatFilter(nextCat);
      } else if (initialListFilter?.kind === "saved") {
        setSavedCatFilter("all");
      }
      setQuery(getUrlSearchParam("q"));
      setActiveQuizSetId(getUrlSearchParam("set"));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [initialView, initialListFilter?.kind, config?.flashcards?.defaultDeck]);

  const loadFullMasterList = async () => {
    if (fullLoaded || loadingFull) return;
    setLoadingFull(true);
    try {
      const res = await fetch("/api/vocab?mode=full");
      const data = await res.json();
      if (data?.success && Array.isArray(data.items)) {
        setItems(data.items);
        setFullLoaded(true);
      }
    } catch {} finally {
      setLoadingFull(false);
    }
  };

  // Auto-expand to full master list when user searches so nothing is hidden behind today's batch
  useEffect(() => {
    if (query.trim().length >= 2 && !fullLoaded && !loadingFull) {
      void loadFullMasterList();
    }
  }, [query, fullLoaded, loadingFull]);

  const toggleSave = (id: string) => {
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const markRecall = (id: string, status: RecallStatus) => {
    setRecall((prev) => {
      const next = { ...prev, [id]: status };
      try { localStorage.setItem(RECALL_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const orderedSlots = useMemo(() => {
    const raw = config?.exploreTabs?.length ? config.exploreTabs : DEFAULT_TABS;
    return raw.slice().sort((a, b) => a.order - b.order).slice(0, 6);
  }, [config?.exploreTabs]);

  const row1Tabs = useMemo(
    () => orderedSlots.slice(0, 3).filter((t) => t.enabled !== false),
    [orderedSlots]
  );

  const row2Tabs = useMemo(
    () => orderedSlots.slice(3, 6).filter((t) => t.enabled !== false),
    [orderedSlots]
  );

  const counts = useMemo(() => {
    const c = { all: items.length, word: 0, idiom: 0, ows: 0, syn_ant: 0, know: 0, review: 0, saved: 0 };
    items.forEach((it) => {
      if (it.type === "word") c.word++;
      else if (it.type === "idiom") c.idiom++;
      else if (it.type === "ows") c.ows++;
      else if (it.type === "syn_ant") c.syn_ant++;
      if (saved.includes(it.id)) c.saved++;
      const r = recall[it.id];
      if (r === "know") c.know++;
      else if (r === "again" || r === "hard") c.review++;
    });
    return c;
  }, [items, saved, recall]);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items.filter((it) =>
      `${it.term} ${it.pronunciation_hi || ""} ${it.meaning_en} ${it.meaning_hi} ${(it.synonyms || []).join(" ")} ${(it.antonyms || []).join(" ")} ${it.trick || ""} ${it.category || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [items, query]);

  const listItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (listFilter.kind === "saved") {
        if (!saved.includes(it.id)) return false;
        if (savedCatFilter !== "all" && it.type !== savedCatFilter) return false;
      } else if (listFilter.kind === "review") {
        const r = recall[it.id];
        if (r !== "again" && r !== "hard") return false;
      } else if (listFilter.kind === "custom") {
        if ((it.category || "").trim().toLowerCase() !== listFilter.value.toLowerCase()) return false;
      } else if (it.type !== listFilter.value) {
        return false;
      }
      if (q) {
        const hay = `${it.term} ${it.meaning_en} ${it.meaning_hi} ${it.extra || ""} ${it.trick || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, listFilter, saved, savedCatFilter, recall, query]);

  const baseDeck = useMemo(() => {
    let arr = items.filter((it) => {
      if (deckFilter === "saved") return saved.includes(it.id);
      if (deckFilter === "review") return recall[it.id] === "again" || recall[it.id] === "hard";
      if (deckFilter !== "all") return it.type === deckFilter;
      return true;
    });
    const lim = Number(config?.flashcards?.cardLimit || 0);
    if (lim > 0 && arr.length > lim) arr = arr.slice(0, lim);
    return arr;
  }, [items, deckFilter, saved, recall, config?.flashcards?.cardLimit]);

  const deckItems = useMemo(() => {
    if (deckOrder.length === 0) return baseDeck;
    const byId = new Map(baseDeck.map((x) => [x.id, x]));
    return [
      ...deckOrder.map((id) => byId.get(id)).filter(Boolean) as VocabItem[],
      ...baseDeck.filter((x) => !deckOrder.includes(x.id)),
    ];
  }, [baseDeck, deckOrder]);

  const safeIdx = deckItems.length > 0 ? Math.min(deckIdx, deckItems.length - 1) : 0;
  const activeCard = deckItems[safeIdx] || null;
  const activeQuizSet =
    normalizedQuizSets.find((s) => s.id === activeQuizSetId) || normalizedQuizSets[0] || null;
  const quizQuestions = activeQuizSet ? activeQuizSet.questions : dailyQuizItems;

  const selectQuizSet = (setId: string) => {
    setActiveQuizSetId(setId);
    setQuizAnswers({});
    setQuizSubmitted(false);
    updateUrlSearchParams({ set: setId || null });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const quizStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    quizQuestions.forEach((q) => {
      const p = quizAnswers[q.id];
      if (p === undefined) return;
      if (p === q.answerIndex) correct++;
      else wrong++;
    });
    return {
      total: quizQuestions.length,
      answered: correct + wrong,
      correct,
      wrong,
      score: Number((correct * 2 - wrong * 0.5).toFixed(2)),
      max: quizQuestions.length * 2,
    };
  }, [quizQuestions, quizAnswers]);

  const practiceCfg = config?.practiceSection || {
    enabled: true,
    title: "Practice Questions",
    subtitle: "Solve topic-wise SSC English MCQs from Question Bank",
    subjectKey: "english",
    ctaLabel: "Open Topic Bank",
  };

  const openTabHref = (tab: VocabExploreTab) => getVocabTabHref(tab, embed);
  const hubHref = embed ? "/vocab?embed=app" : "/vocab";
  const savedHref = embed ? "/vocab/saved?embed=app" : "/vocab/saved";

  const getTabCount = (tab: VocabExploreTab): string => {
    const master = rotationMeta?.countsByType;
    if (tab.action === "word") return `${master ? master.word : counts.word}`;
    if (tab.action === "idiom") return `${master ? master.idiom : counts.idiom}`;
    if (tab.action === "ows") return `${master ? master.ows : counts.ows}`;
    if (tab.action === "syn_ant") return `${master ? master.syn_ant : counts.syn_ant}`;
    if (tab.action === "flashcards") return `${rotationMeta?.totalMaster ?? items.length}`;
    if (tab.action === "quiz") return `${normalizedQuizSets.length || (dailyQuizItems.length > 0 ? 1 : 0)}`;
    return `${items.filter((x) => (x.category || "").toLowerCase() === (tab.categoryKey || "").toLowerCase()).length}`;
  };

  const renderWordCard = (item: VocabItem, idx: number) => {
    const b = typeBadge(item.type);
    const { syns, ants, notes } = parseSynAnt(item);
    const isSaved = saved.includes(item.id);
    const showTrick = Boolean(openTricks[item.id]);
    const hasImg = Boolean(item.image_url && /^https?:\/\//i.test(item.image_url) && !failedImgs[item.id]);

    return (
      <article
        key={item.id}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
      >
        <div className="flex items-start gap-3">
          {hasImg ? (
            <img
              src={item.image_url}
              alt={item.term}
              onError={() => setFailedImgs((p) => ({ ...p, [item.id]: true }))}
              className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover bg-slate-50"
            />
          ) : (
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border text-2xl font-black"
              style={{ backgroundColor: `${b.accent}14`, borderColor: `${b.accent}35`, color: b.accent }}
            >
              {item.term.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-400">{idx + 1}.</span>
              <h3 className="text-base font-extrabold text-slate-900">{item.term}</h3>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${b.cls}`}>
                {item.pos || b.label}
              </span>
            </div>
            {item.pronunciation_hi && (
              <p className="text-xs font-medium text-slate-500 mt-0.5">{item.pronunciation_hi}</p>
            )}
            {config?.showHindi !== false && item.meaning_hi && (
              <p className="text-sm font-bold text-indigo-700 mt-0.5">{item.meaning_hi}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleSave(item.id)}
              aria-label={isSaved ? "Remove bookmark" : "Save word"}
              className={`rounded-lg border p-1.5 transition cursor-pointer ${
                isSaved
                  ? "border-amber-300 bg-amber-50 text-amber-600"
                  : "border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-600"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => speakWord(item.term)}
              aria-label={`Pronounce ${item.term}`}
              className="rounded-lg border border-indigo-200 bg-indigo-50 p-1.5 text-indigo-600 hover:bg-indigo-100 transition cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-800 font-medium">
          {item.meaning_en}
        </div>

        <div className="space-y-1 text-xs text-slate-700">
          {syns.length > 0 && (
            <p><strong className="text-emerald-700">Synonyms:</strong> {syns.join(", ")}</p>
          )}
          {ants.length > 0 && (
            <p><strong className="text-rose-700">Antonyms:</strong> {ants.join(", ")}</p>
          )}
          {notes.length > 0 && (
            <p><strong className="text-indigo-700">Note:</strong> {notes.join(" · ")}</p>
          )}
          {config?.showExamples !== false && item.example && (
            <div className="space-y-1 italic text-slate-600">
              <strong className="not-italic text-indigo-600">
                {item.example.includes("\n") ? "Examples:" : "Example:"}
              </strong>
              {item.example.includes("\n") ? (
                <ul className="space-y-0.5 pl-0 list-none">
                  {item.example
                    .split(/\r?\n/)
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, ei) => (
                      <li key={ei} className="leading-snug">{line}</li>
                    ))}
                </ul>
              ) : (
                <span> {item.example}</span>
              )}
            </div>
          )}
        </div>

        {config?.showTricks !== false && item.trick && (
          <div>
            <button
              type="button"
              onClick={() => setOpenTricks((p) => ({ ...p, [item.id]: !p[item.id] }))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {showTrick ? "Hide Memory Trick" : "Memory Trick"}
            </button>
            {showTrick && (
              <p className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                {item.trick}
              </p>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-16">
      {/* Website-Matching Header */}
      {!embed && (
        <section className="bg-white border-b border-slate-200/80 py-5 px-4">
          <div className="mx-auto max-w-5xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-2 flex-wrap">
              <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
              <span>/</span>
              {view === "hub" ? (
                <span className="text-slate-800 font-semibold">Daily Vocabulary</span>
              ) : (
                <>
                  <Link href={hubHref} className="hover:text-blue-600 transition-colors">
                    Daily Vocabulary
                  </Link>
                  <span>/</span>
                  <span className="text-slate-800 font-semibold">
                    {view === "list"
                      ? listFilter.title
                      : view === "flashcard"
                      ? "Flashcards"
                      : "Vocab Quiz"}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {view === "list"
                    ? listFilter.title
                    : view === "flashcard"
                    ? "Vocabulary Flashcards"
                    : view === "quiz"
                    ? "Vocabulary Quiz"
                    : config?.headerTitle || "Daily SSC Vocabulary"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {config?.subtitle || "Bilingual words, idioms, one-word substitutions & flashcards"}
                  {rotationMeta?.isRotated && !fullLoaded && (
                    <span className="ml-2 inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      Daily Fresh Set · {rotationMeta.dateKey}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {view !== "hub" && (
                  <Link
                    href={hubHref}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Explore
                  </Link>
                )}
                <Link
                  href={savedHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${counts.saved > 0 ? "fill-amber-500 text-amber-500" : ""}`} />
                  Saved ({counts.saved})
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {!embed && (
        <div className="mx-auto max-w-5xl px-4">
          <AdBanner slot="vocab-top-banner" className="my-3" />
        </div>
      )}

      <div className="mx-auto max-w-5xl px-4 mt-4 space-y-5">
        {/* HUB VIEW */}
        {view === "hub" && (
          <>
            {/* Search + Personal Quick Stats */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search words, idioms, synonyms or Hindi meaning..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-800 placeholder-slate-400 shadow-xs focus:border-blue-600 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="shrink-0 sm:w-auto">
                <Link
                  href={savedHref}
                  className="flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" /> Saved ({counts.saved})
                </Link>
              </div>
            </div>

            {query.trim() ? (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-500">
                  Search results ({searchHits.length})
                </p>
                {searchHits.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                    No matching vocabulary entries found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchHits.map((it, i) => renderWordCard(it, i))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Row 1 (slot-preserved, auto-fills cleanly if 1–3 tabs enabled) */}
                {row1Tabs.length > 0 && (
                  <div
                    className={`grid gap-2.5 sm:gap-3.5 ${
                      row1Tabs.length === 1
                        ? "grid-cols-1"
                        : row1Tabs.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-3"
                    }`}
                  >
                    {row1Tabs.map((tab) => {
                    const Icon = getIcon(tab.icon);
                    const countText = getTabCount(tab);
                    return (
                      <Link
                        key={tab.id}
                        href={openTabHref(tab)}
                        className="group rounded-2xl border bg-white p-3 sm:p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm cursor-pointer flex flex-col gap-2"
                        style={{ borderColor: `${tab.accentColor}35` }}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div
                            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border"
                            style={{ backgroundColor: `${tab.accentColor}14`, borderColor: `${tab.accentColor}30`, color: tab.accentColor }}
                          >
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                            style={{ backgroundColor: `${tab.accentColor}14`, color: tab.accentColor }}
                          >
                            {countText}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug line-clamp-2">{tab.title}</h3>
                      </Link>
                    );
                  })}
                  </div>
                )}

                {/* Middle — Practice Questions Banner */}
                {practiceCfg.enabled !== false && (
                  <Link
                    href="/practice"
                    className="flex items-center justify-between gap-4 rounded-2xl bg-slate-900 p-5 sm:p-6 text-white shadow-sm transition hover:bg-slate-800"
                  >
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        <Target className="h-3.5 w-3.5" /> Topic Question Bank
                      </div>
                      <h3 className="text-lg sm:text-xl font-extrabold">{practiceCfg.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-xl">{practiceCfg.subtitle}</p>
                      <div className="pt-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-extrabold text-slate-900">
                          {practiceCfg.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                    <div className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300">
                      <BookOpen className="h-8 w-8" />
                    </div>
                  </Link>
                )}

                {/* Row 2 (slot-preserved, crisp card with left color accent, auto-fills!) */}
                {row2Tabs.length > 0 && (
                  <div
                    className={`grid gap-2.5 sm:gap-3.5 ${
                      row2Tabs.length === 1
                        ? "grid-cols-1"
                        : row2Tabs.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-3"
                    }`}
                  >
                    {row2Tabs.map((tab) => {
                      const Icon = getIcon(tab.icon);
                      const isWide = row2Tabs.length <= 2;
                      const countText = getTabCount(tab);
                      return (
                        <Link
                          key={tab.id}
                          href={openTabHref(tab)}
                          className="group overflow-hidden rounded-2xl border bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm cursor-pointer flex"
                          style={{ borderColor: `${tab.accentColor}38` }}
                        >
                          <div className="w-1 shrink-0" style={{ backgroundColor: tab.accentColor }} />
                          <div
                            className={`flex flex-1 gap-2.5 p-3 sm:p-4 ${
                              isWide ? "flex-row items-center text-left" : "flex-col items-center justify-between text-center"
                            }`}
                          >
                            <div
                              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border"
                              style={{ backgroundColor: `${tab.accentColor}16`, borderColor: `${tab.accentColor}35`, color: tab.accentColor }}
                            >
                              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                            </div>
                            <div className={isWide ? "flex-1 min-w-0" : "space-y-0.5"}>
                              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug line-clamp-2">{tab.title}</h3>
                              {tab.subtitle && (
                                <p className="text-[10.5px] text-slate-500 font-medium truncate">{tab.subtitle}</p>
                              )}
                            </div>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-extrabold shrink-0"
                              style={{ backgroundColor: `${tab.accentColor}16`, color: tab.accentColor }}
                            >
                              {countText}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Daily Quiz Section (Empty by default — Admin controlled!) */}
                {config?.dailyQuizSection?.enabled !== false && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Daily Practice</p>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                          {config?.dailyQuizSection?.title || "Daily Quiz"}
                        </h2>
                        {config?.dailyQuizSection?.subtitle && (
                          <p className="text-xs text-slate-500">{config.dailyQuizSection.subtitle}</p>
                        )}
                      </div>
                      {normalizedQuizSets.length > 0 && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700">
                          {normalizedQuizSets.length} {normalizedQuizSets.length === 1 ? "Quiz" : "Quizzes"}
                        </span>
                      )}
                    </div>
                    {normalizedQuizSets.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                        <p className="text-sm font-bold text-slate-700">No Daily Quiz published yet</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Questions added from Admin Panel will appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {normalizedQuizSets.map((qSet, sIdx) => {
                          const setHref = embed
                            ? `/vocab/quiz?set=${encodeURIComponent(qSet.id)}&embed=app`
                            : `/vocab/quiz?set=${encodeURIComponent(qSet.id)}`;
                          const isLatest = sIdx === 0;
                          return (
                            <Link
                              key={qSet.id}
                              href={setHref}
                              className="group rounded-2xl border border-indigo-100 bg-white p-4 shadow-xs transition hover:border-indigo-300 hover:shadow-sm flex flex-col gap-3"
                            >
                              <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                  <HelpCircle className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="text-sm font-extrabold text-slate-900">
                                      {qSet.title}
                                    </h3>
                                    {isLatest && (
                                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9.5px] font-black uppercase text-emerald-700">
                                        Latest
                                      </span>
                                    )}
                                  </div>
                                  {qSet.passage_title && (
                                    <p className="text-xs font-semibold text-slate-600 line-clamp-1">
                                      RC: {qSet.passage_title}
                                    </p>
                                  )}
                                  {qSet.passage_source && (
                                    <p className="text-[11px] text-slate-400">
                                      {qSet.passage_source}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                                <span className="font-bold text-slate-600">
                                  {qSet.questionCount} Qs · +2 / −0.5{qSet.rcCount > 0 ? ` · ${qSet.rcCount} RC` : ""}
                                </span>
                                <span className="inline-flex items-center gap-1 font-extrabold text-indigo-600 group-hover:translate-x-0.5 transition">
                                  {config?.dailyQuizSection?.ctaLabel || "Start Quiz"}
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* SCROLLABLE FEED VIEW */}
        {view === "list" && (
          <div className="space-y-4">
            {listFilter.kind === "saved" && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${counts.saved})` },
                    { id: "word", label: "Words" },
                    { id: "idiom", label: "Idioms" },
                    { id: "ows", label: "One Word" },
                    { id: "syn_ant", label: "Syn / Ant" },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSavedCatFilter(c.id);
                      updateUrlSearchParams({ cat: c.id === "all" ? null : c.id });
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      savedCatFilter === c.id
                        ? "bg-amber-500 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter inside ${listFilter.title}...`}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-600 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-2 text-slate-400 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {listItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                {listFilter.kind === "saved"
                  ? "No saved items yet. Click the bookmark icon on any word, flashcard, or quiz question."
                  : "No entries available yet."}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {listItems.map((it, idx) => renderWordCard(it, idx))}
                </div>
                {!fullLoaded && rotationMeta && listFilter.kind === "type" && (rotationMeta.countsByType[listFilter.value as VocabType] || 0) > listItems.length && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => void loadFullMasterList()}
                      disabled={loadingFull}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
                    >
                      {loadingFull
                        ? "Loading full library..."
                        : `Load Full List (${rotationMeta.countsByType[listFilter.value as VocabType]} total)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* FLASHCARDS VIEW */}
        {view === "flashcard" && (
          <div className="mx-auto max-w-xl space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${counts.all})` },
                  { id: "word", label: `Words (${counts.word})` },
                  { id: "idiom", label: `Idioms (${counts.idiom})` },
                  { id: "ows", label: `One Word (${counts.ows})` },
                  { id: "syn_ant", label: `Syn/Ant (${counts.syn_ant})` },
                  { id: "saved", label: `Saved (${counts.saved})` },
                  { id: "review", label: `Review (${counts.review})` },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setDeckFilter(c.id);
                    setDeckIdx(0);
                    setDeckFlipped(false);
                    setDeckOrder([]);
                    updateUrlSearchParams({ deck: c.id === "all" ? null : c.id });
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    deckFilter === c.id
                      ? "bg-violet-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {!activeCard ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No cards in this deck yet.
              </div>
            ) : (() => {
              const b = typeBadge(activeCard.type);
              const { syns, ants } = parseSynAnt(activeCard);
              const isSaved = saved.includes(activeCard.id);
              const rec = recall[activeCard.id];
              const goNext = () => {
                setDeckFlipped(false);
                setDeckIdx((i) => (i + 1 < deckItems.length ? i + 1 : 0));
              };
              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">
                      Card {safeIdx + 1} / {deckItems.length}
                    </span>
                    <div className="flex items-center gap-2">
                      {config?.flashcards?.allowShuffle !== false && (
                        <button
                          type="button"
                          onClick={() => {
                            const ids = baseDeck.map((x) => x.id);
                            for (let i = ids.length - 1; i > 0; i--) {
                              const j = Math.floor(Math.random() * (i + 1));
                              [ids[i], ids[j]] = [ids[j], ids[i]];
                            }
                            setDeckOrder(ids);
                            setDeckIdx(0);
                            setDeckFlipped(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Shuffle className="h-3 w-3" /> Shuffle
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setDeckIdx(0); setDeckFlipped(false); }}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    </div>
                  </div>

                  <div
                    onClick={() => setDeckFlipped((v) => !v)}
                    className="overflow-hidden rounded-2xl border-2 bg-white shadow-sm cursor-pointer min-h-[300px] flex flex-col"
                    style={{ borderColor: deckFlipped ? b.accent : "#E2E8F0" }}
                  >
                    <div className="h-1 w-full" style={{ backgroundColor: b.accent }} />
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${b.cls}`}>
                          {activeCard.pos || b.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); speakWord(activeCard.term); }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 p-1.5 text-indigo-600 cursor-pointer"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleSave(activeCard.id); }}
                            className={`rounded-lg border p-1.5 cursor-pointer ${
                              isSaved ? "border-amber-300 bg-amber-50 text-amber-600" : "border-slate-200 bg-slate-50 text-slate-400"
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        </div>
                      </div>

                      {!deckFlipped ? (
                        <div className="py-8 text-center space-y-3">
                          {config?.flashcards?.showImage !== false && activeCard.image_url && /^https?:\/\//i.test(activeCard.image_url) && (
                            <img
                              src={activeCard.image_url}
                              alt={activeCard.term}
                              className="mx-auto h-24 w-24 rounded-2xl border border-slate-200 object-cover"
                            />
                          )}
                          <h2 className="text-3xl font-black text-slate-900">{activeCard.term}</h2>
                          {activeCard.pronunciation_hi && (
                            <p className="text-sm font-semibold text-slate-500">{activeCard.pronunciation_hi}</p>
                          )}
                          {config?.flashcards?.showHindiHint && activeCard.meaning_hi && (
                            <p className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                              {activeCard.meaning_hi}
                            </p>
                          )}
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-600">
                              <Eye className="h-3.5 w-3.5" /> Click card to reveal meaning
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="py-4 space-y-3">
                          <h3 className="text-xl font-black text-slate-900">{activeCard.term}</h3>
                          <p className="text-sm font-semibold text-slate-800">{activeCard.meaning_en}</p>
                          {activeCard.meaning_hi && (
                            <p className="rounded-xl bg-indigo-50 px-3.5 py-2 text-sm font-bold text-indigo-900">
                              {activeCard.meaning_hi}
                            </p>
                          )}
                          {syns.length > 0 && (
                            <p className="text-xs"><strong className="text-emerald-700">Syn:</strong> {syns.join(", ")}</p>
                          )}
                          {ants.length > 0 && (
                            <p className="text-xs"><strong className="text-rose-700">Ant:</strong> {ants.join(", ")}</p>
                          )}
                          {config?.flashcards?.showTrickOnBack !== false && activeCard.trick && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                              <Lightbulb className="mr-1 inline h-3.5 w-3.5" /> {activeCard.trick}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="text-center text-[11px] font-semibold text-slate-400">
                        {deckFlipped ? "Click to flip back" : "Tap anywhere to flip"}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => { markRecall(activeCard.id, "again"); goNext(); }}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold cursor-pointer ${
                        rec === "again" ? "bg-amber-600 text-white border-amber-600" : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      Again
                    </button>
                    <button
                      type="button"
                      onClick={() => { markRecall(activeCard.id, "hard"); goNext(); }}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold cursor-pointer ${
                        rec === "hard" ? "bg-indigo-600 text-white border-indigo-600" : "bg-indigo-50 text-indigo-800 border-indigo-200"
                      }`}
                    >
                      Hard
                    </button>
                    <button
                      type="button"
                      onClick={() => { markRecall(activeCard.id, "know"); goNext(); }}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        rec === "know" ? "bg-emerald-600 text-white border-emerald-600" : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> Know
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={safeIdx === 0}
                      onClick={() => { setDeckFlipped(false); setDeckIdx((i) => Math.max(0, i - 1)); }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={safeIdx >= deckItems.length - 1}
                      onClick={() => { setDeckFlipped(false); setDeckIdx((i) => Math.min(deckItems.length - 1, i + 1)); }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* QUIZ VIEW (Admin-only Daily Quiz questions, zero auto/sample data) */}
        {view === "quiz" && (
          <div className="mx-auto max-w-2xl space-y-4">
            {quizQuestions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
                <HelpCircle className="mx-auto h-7 w-7 text-indigo-500 mb-2" />
                <p className="text-sm font-extrabold text-slate-900">No quiz questions added yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Questions added from Admin Panel will appear here automatically.
                </p>
              </div>
            ) : (() => {
              const rcCount = quizQuestions.filter((it) => Boolean(extractRcParts(it).passage)).length;
              const otherCount = Math.max(0, quizQuestions.length - rcCount);
              const progressPct =
                quizStats.total > 0 ? Math.round((quizStats.answered / quizStats.total) * 100) : 0;
              const accuracyPct =
                quizStats.answered > 0
                  ? Math.round((quizStats.correct / quizStats.answered) * 100)
                  : 0;
              const perfLabel =
                accuracyPct >= 80 ? "Excellent" : accuracyPct >= 55 ? "Good Effort" : "Keep Practicing";
              const perfCls =
                accuracyPct >= 80
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : accuracyPct >= 55
                  ? "border-amber-200 bg-amber-50 text-amber-700"
                  : "border-rose-200 bg-rose-50 text-rose-700";

              const handleSubmitQuiz = () => {
                if (quizStats.answered === 0) return;
                setQuizSubmitted(true);
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              };

              const handleRetryQuiz = () => {
                setQuizAnswers({});
                setQuizSubmitted(false);
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              };

              return (
              <>
                {normalizedQuizSets.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {normalizedQuizSets.map((qSet) => {
                      const active = activeQuizSet?.id === qSet.id;
                      return (
                        <button
                          key={qSet.id}
                          type="button"
                          onClick={() => selectQuizSet(qSet.id)}
                          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                            active
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                          }`}
                        >
                          {qSet.title}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-xs space-y-3 ${quizSubmitted ? "border-indigo-200" : "border-slate-200"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {quizSubmitted ? "Quiz Result" : activeQuizSet?.title || "Daily Vocab Quiz"}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {quizSubmitted
                            ? `${perfLabel} · ${accuracyPct}% accuracy`
                            : `${quizStats.total} Qs · +2 / −0.5${rcCount > 0 ? ` · ${rcCount} RC + ${otherCount} Grammar/Vocab` : ""}`}
                        </p>
                      </div>
                    </div>
                    {quizSubmitted && (
                      <span className={`rounded-full border px-3 py-1 text-xs font-black ${perfCls}`}>
                        {quizStats.score}/{quizStats.max}
                      </span>
                    )}
                  </div>
                  {!quizSubmitted ? (
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>{quizStats.answered} of {quizStats.total} answered</span>
                        <span className="text-indigo-600">Submit bar stays pinned below</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                      <div><p className="text-[10px] font-bold uppercase text-slate-500">Correct</p><p className="text-base font-black text-emerald-600">{quizStats.correct}</p></div>
                      <div><p className="text-[10px] font-bold uppercase text-slate-500">Wrong</p><p className="text-base font-black text-rose-600">{quizStats.wrong}</p></div>
                      <div><p className="text-[10px] font-bold uppercase text-slate-500">Skipped</p><p className="text-base font-black text-slate-500">{quizStats.total - quizStats.answered}</p></div>
                      <div><p className="text-[10px] font-bold uppercase text-slate-500">Accuracy</p><p className="text-base font-black text-indigo-600">{accuracyPct}%</p></div>
                    </div>
                  )}
                </div>

                {quizSubmitted && (
                  <div className="my-2">
                    <AdBanner slot="vocab-quiz-result" />
                  </div>
                )}

                {(() => {
                  const seenPassages = new Set<string>();
                  let shownGrammarHeading = false;
                  return quizQuestions.map((q, qi) => {
                    const picked = quizAnswers[q.id];
                    const isSaved = saved.includes(q.id);
                    const rc = extractRcParts(q);
                    const passageKey = rc.passage
                      ? rc.passage.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80)
                      : "";
                    const isFirstOfPassage = Boolean(passageKey && !seenPassages.has(passageKey));
                    if (passageKey) seenPassages.add(passageKey);

                    const rcRangeCount = isFirstOfPassage
                      ? quizQuestions.filter((item) => {
                          const p = extractRcParts(item).passage;
                          return (
                            p &&
                            p.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80) === passageKey
                          );
                        }).length
                      : 0;

                    const showGrammarDivider =
                      !rc.passage && seenPassages.size > 0 && !shownGrammarHeading;
                    if (showGrammarDivider) shownGrammarHeading = true;
                    const wordCount = rc.passage ? rc.passage.split(/\s+/).filter(Boolean).length : 0;
                    const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

                    return (
                      <React.Fragment key={q.id}>
                        {isFirstOfPassage && (
                          <article className="rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-xs space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
                                📖 READING PASSAGE · Q{qi + 1}–Q{qi + rcRangeCount}
                              </span>
                              <span className="text-[11px] font-bold text-amber-700">
                                ~{wordCount} words • ⏱️ {readMinutes}m read
                              </span>
                            </div>
                            {(rc.passageTitle || rc.passageSource) && (
                              <div className="space-y-0.5">
                                {rc.passageTitle && (
                                  <h3 className="text-[15px] font-extrabold leading-snug text-amber-950">
                                    {rc.passageTitle}
                                  </h3>
                                )}
                                {rc.passageSource && (
                                  <p className="text-[11px] font-bold text-amber-700">
                                    {rc.passageSource}
                                  </p>
                                )}
                              </div>
                            )}
                            <div className="space-y-3 text-[14px] leading-7 text-slate-800 font-normal">
                              {rc.passage
                                .split(/\n\s*\n+/)
                                .map((para) => para.trim())
                                .filter(Boolean)
                                .map((para, pi) => (
                                  <p key={pi}>{para}</p>
                                ))}
                            </div>
                          </article>
                        )}

                        {showGrammarDivider && (
                          <div className="flex items-center gap-2.5 pt-2">
                            <div className="h-px flex-1 bg-slate-200" />
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-600">
                              Grammar &amp; Vocabulary · Q{qi + 1}–Q{quizQuestions.length}
                            </span>
                            <div className="h-px flex-1 bg-slate-200" />
                          </div>
                        )}

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                                Q{qi + 1}
                              </span>
                              {q.topic && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200/60">
                                  {q.topic}
                                </span>
                              )}
                              {q.date && (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  {q.date}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleSave(q.id)}
                              className={`rounded-lg border p-1.5 shrink-0 cursor-pointer ${
                                isSaved ? "border-amber-300 bg-amber-50 text-amber-600" : "border-slate-200 bg-slate-50 text-slate-400"
                              }`}
                            >
                              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                            </button>
                          </div>

                          {rc.passage ? (
                            <div className="space-y-1.5">
                              <span className="inline-block rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                                ❓ QUESTION PROMPT
                              </span>
                              <p className="text-sm font-extrabold leading-relaxed text-slate-900 whitespace-pre-line">
                                {rc.prompt}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm font-extrabold leading-relaxed text-slate-900 whitespace-pre-line">
                              {rc.prompt}
                            </p>
                          )}

                          {rc.passage && !isFirstOfPassage && (
                            <details className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-slate-800">
                              <summary className="cursor-pointer font-extrabold text-amber-900 select-none">
                                📖 View Passage
                              </summary>
                              <div className="mt-2 space-y-2.5 leading-relaxed text-slate-800">
                                {rc.passage
                                  .split(/\n\s*\n+/)
                                  .map((para) => para.trim())
                                  .filter(Boolean)
                                  .map((para, pi) => (
                                    <p key={pi}>{para}</p>
                                  ))}
                              </div>
                            </details>
                          )}

                          <div className="space-y-1.5">
                            {q.options.map((opt, oi) => {
                              const chosen = picked === oi;
                              const isAns = oi === q.answerIndex;
                              let cls = "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100";
                              if (quizSubmitted) {
                                if (isAns) cls = "border-emerald-500 bg-emerald-50 text-emerald-900";
                                else if (chosen) cls = "border-rose-500 bg-rose-50 text-rose-900";
                              } else if (chosen) {
                                cls = "border-blue-600 bg-blue-50 text-blue-900";
                              }
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: oi }))}
                                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${cls}`}
                                >
                                  <span>{String.fromCharCode(65 + oi)}. {opt}</span>
                                  {quizSubmitted && isAns && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                                  {quizSubmitted && chosen && !isAns && <XCircle className="h-4 w-4 text-rose-600" />}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && q.explanation && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  });
                })()}

                {/* Sticky Bottom Submit / Result Action Bar */}
                <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
                  {!quizSubmitted ? (
                    <>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-extrabold text-slate-900">
                          {quizStats.answered} / {quizStats.total} Answered
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={quizStats.answered === 0}
                        onClick={handleSubmitQuiz}
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                      >
                        Submit Quiz
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                          Score: {quizStats.score}/{quizStats.max}
                        </p>
                        <p className="text-[11px] font-bold text-slate-500">
                          {perfLabel} · {accuracyPct}% accuracy
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Top ↑
                      </button>
                      <button
                        type="button"
                        onClick={handleRetryQuiz}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry
                      </button>
                    </>
                  )}
                </div>
              </>
              );
            })()}
          </div>
        )}
        {/* Chapter Cross-Links for fast switching & strong internal SEO linking */}
        {view !== "hub" && !embed && (
          <nav
            aria-label="Vocabulary chapters"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
          >
            <Link
              href={hubHref}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Vocab Hub
            </Link>
            {STATIC_VOCAB_ROUTES.filter((r) => r.indexable).map((r) => {
              const active = initialRouteSlug === r.slug;
              return (
                <Link
                  key={r.slug}
                  href={`/vocab/${r.slug}`}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                  }`}
                >
                  {r.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {!embed && (
        <div className="mx-auto max-w-5xl px-4 mt-6">
          <AdBanner slot="vocab-bottom-banner" className="my-3" />
        </div>
      )}
    </div>
  );
}
