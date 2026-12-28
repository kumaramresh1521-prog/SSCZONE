"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Languages,
  PlusCircle,
  Sliders,
  RefreshCw,
  Pin,
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  Save,
  ShieldCheck,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Layers,
  BookOpen,
  LayoutGrid,
  Upload,
  Check,
  X,
} from "lucide-react";
import type {
  VocabConfig,
  VocabDailyQuizItem,
  VocabExploreTab,
  VocabItem,
  VocabRotationMode,
  VocabTabAction,
  VocabTabIcon,
  VocabType,
} from "@/lib/vocab-store";

const ACTION_OPTIONS: Array<{ value: VocabTabAction; label: string }> = [
  { value: "word", label: "Today's Words (Scroll)" },
  { value: "idiom", label: "Idioms & Phrases" },
  { value: "ows", label: "One-Word Sub." },
  { value: "syn_ant", label: "Syn & Antonyms" },
  { value: "flashcards", label: "Flashcards Deck" },
  { value: "quiz", label: "Vocab Quiz" },
  { value: "custom", label: "Custom Category" },
];

const ICON_OPTIONS: VocabTabIcon[] = [
  "book",
  "message",
  "sparkles",
  "repeat",
  "layers",
  "quiz",
  "star",
  "zap",
  "bookmark",
  "target",
];

const COLOR_PRESETS = [
  "#4F46E5",
  "#D97706",
  "#0284C7",
  "#059669",
  "#7C3AED",
  "#E11D48",
  "#0D9488",
  "#EA580C",
];

type TabId = "list" | "editor" | "bulk" | "dailyquiz" | "remote";

interface FormState {
  id?: string;
  date: string;
  type: VocabType;
  category: string;
  pos: string;
  term: string;
  pronunciation_hi: string;
  ipa: string;
  image_url: string;
  meaning_en: string;
  meaning_hi: string;
  synonyms_text: string;
  antonyms_text: string;
  trick: string;
  extra: string;
  example: string;
  example_hi: string;
  exam_tag: string;
  is_pinned: boolean;
  active: boolean;
}

const istToday = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const emptyForm = (): FormState => ({
  date: istToday(),
  type: "word",
  category: "",
  pos: "Adj",
  term: "",
  pronunciation_hi: "",
  ipa: "",
  image_url: "",
  meaning_en: "",
  meaning_hi: "",
  synonyms_text: "",
  antonyms_text: "",
  trick: "",
  extra: "",
  example: "",
  example_hi: "",
  exam_tag: "SSC CGL / CHSL",
  is_pinned: false,
  active: true,
});

export default function AdminVocabPage() {
  const [tab, setTab] = useState<TabId>("list");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkType, setBulkType] = useState<VocabType>("ows");

  const parsedBulk = useMemo(() => {
    const raw = bulkText.trim();
    if (!raw) return [] as Array<Partial<VocabItem>>;
    if (raw.startsWith("[")) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      } catch {
        return [];
      }
    }
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && line.includes("|"))
      .map((line) => {
        const cols = line.split("|").map((c) => c.trim());
        return {
          type: bulkType,
          term: cols[0] || "",
          meaning_en: cols[1] || "",
          meaning_hi: cols[2] || "",
          trick: cols[3] || "",
          example: cols[4] || "",
        };
      })
      .filter((x) => x.term && x.meaning_en);
  }, [bulkText, bulkType]);

  const submitBulkImport = async () => {
    if (parsedBulk.length === 0) {
      toast.error("Paste valid JSON array or 'Term | English | Hindi | Trick | Example' lines.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultType: bulkType, items: parsedBulk }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Import failed");
      toast.success(`Imported ${data.added} entries (${data.skipped} duplicates/invalid skipped)`);
      setBulkText("");
      await loadAll();
      setTab("list");
    } catch (err: any) {
      toast.error(err?.message || "Bulk import failed");
    } finally {
      setSaving(false);
    }
  };
  const [config, setConfig] = useState<VocabConfig | null>(null);
  const [items, setItems] = useState<VocabItem[]>([]);
  const [dailyQuizItems, setDailyQuizItems] = useState<VocabDailyQuizItem[]>([]);
  const [dqBulkText, setDqBulkText] = useState("");
  const [bankTopics, setBankTopics] = useState<Array<{ id: number; title: string }>>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);
  const [perTopicCount, setPerTopicCount] = useState(5);
  const [replaceExistingDq, setReplaceExistingDq] = useState(true);
  const [randomPickDq, setRandomPickDq] = useState(true);
  const [loadingBankTopics, setLoadingBankTopics] = useState(false);
  const [editingDqId, setEditingDqId] = useState<string | null>(null);
  const [dqEditDraft, setDqEditDraft] = useState<{
    question: string;
    options: [string, string, string, string];
    answerIndex: 0 | 1 | 2 | 3;
    explanation: string;
    topic: string;
  }>({ question: "", options: ["", "", "", ""], answerIndex: 0, explanation: "", topic: "" });
  const [dqSingleDraft, setDqSingleDraft] = useState<{
    question: string;
    options: [string, string, string, string];
    answerIndex: 0 | 1 | 2 | 3;
    explanation: string;
    topic: string;
  }>({ question: "", options: ["", "", "", ""], answerIndex: 0, explanation: "", topic: "" });
  const [showDqBulk, setShowDqBulk] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"all" | VocabType>("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(() => emptyForm());

  const loadBankTopics = useCallback(async () => {
    setLoadingBankTopics(true);
    try {
      const res = await fetch("/api/admin/vocab?scope=bank_topics&subjectId=2", {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.topics)) {
        setBankTopics(data.topics);
        setSelectedTopicIds((prev) => {
          if (prev.length > 0) return prev;
          const defaults = data.topics
            .filter((t: { id: number; title: string }) =>
              /synonym|one word|idiom/i.test(t.title)
            )
            .slice(0, 3)
            .map((t: { id: number }) => t.id);
          return defaults;
        });
      }
    } catch {
      // ignore topic load error; user can retry
    } finally {
      setLoadingBankTopics(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "dailyquiz" && bankTopics.length === 0) {
      void loadBankTopics();
    }
  }, [tab, bankTopics.length, loadBankTopics]);

  const toggleTopicSelection = (topicId: number) => {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : prev.length >= 6
        ? prev
        : [...prev, topicId]
    );
  };

  const pullDailyQuizFromBank = async () => {
    if (selectedTopicIds.length === 0) {
      toast.error("Select at least 1 topic from Question Bank");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pull_from_bank",
          topicIds: selectedTopicIds,
          perTopic: perTopicCount,
          replaceExisting: replaceExistingDq,
          randomPick: randomPickDq,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Load failed");
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
      toast.success(
        `Loaded ${data.added} Question Bank Qs${data.skipped ? ` (${data.skipped} unavailable)` : ""}`
      );
    } catch (err: any) {
      toast.error(err?.message || "Load failed");
    } finally {
      setSaving(false);
    }
  };

  const saveDailyQuizSectionSettings = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_daily_quiz_section",
          dailyQuizSection: config.dailyQuizSection,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      setConfig(data.config);
      toast.success("Daily Quiz section settings saved!");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const addSingleDailyQuizItem = async () => {
    if (!dqSingleDraft.question.trim() || dqSingleDraft.options.some((o) => !o.trim())) {
      toast.error("Fill question and all 4 options");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_daily_quiz",
          quizItems: [
            {
              question: dqSingleDraft.question.trim(),
              options: dqSingleDraft.options.map((o) => o.trim()),
              answerIndex: dqSingleDraft.answerIndex,
              explanation: dqSingleDraft.explanation.trim(),
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
      setDqSingleDraft({
        question: "",
        options: ["", "", "", ""],
        answerIndex: 0,
        explanation: "",
        topic: "",
      });
      toast.success("Question added to Daily Quiz");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleDailyQuizItem = async (item: VocabDailyQuizItem) => {
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_daily_quiz_item",
          id: item.id,
          active: item.active === false,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Toggle failed");
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
      toast.success(item.active === false ? "Question shown" : "Question hidden");
    } catch (err: any) {
      toast.error(err?.message || "Toggle failed");
    }
  };

  const startEditDqItem = (q: VocabDailyQuizItem) => {
    setEditingDqId(q.id);
    setDqEditDraft({
      question: q.question,
      options: [q.options[0], q.options[1], q.options[2], q.options[3]],
      answerIndex: q.answerIndex,
      explanation: q.explanation || "",
      topic: q.topic || "",
    });
  };

  const saveEditDqItem = async () => {
    if (!editingDqId) return;
    if (!dqEditDraft.question.trim() || dqEditDraft.options.some((o) => !o.trim())) {
      toast.error("Fill question and all 4 options");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_daily_quiz_item",
          id: editingDqId,
          question: dqEditDraft.question.trim(),
          options: dqEditDraft.options.map((o) => o.trim()),
          answerIndex: dqEditDraft.answerIndex,
          explanation: dqEditDraft.explanation.trim(),
          topic: dqEditDraft.topic.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Update failed");
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
      setEditingDqId(null);
      toast.success("Question updated");
    } catch (err: any) {
      toast.error(err?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const clearAllDailyQuizItems = async () => {
    if (dailyQuizItems.length === 0) return;
    if (!window.confirm(`Clear all ${dailyQuizItems.length} Daily Quiz questions?`)) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_daily_quiz" }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Clear failed");
      setDailyQuizItems([]);
      toast.success("Daily Quiz cleared");
    } catch (err: any) {
      toast.error(err?.message || "Clear failed");
    } finally {
      setSaving(false);
    }
  };

  const parsedDqBulk = useMemo(() => {
    const raw = dqBulkText.trim();
    if (!raw) return [] as Array<{ question: string; options: string[]; answer: string; explanation?: string }>;
    if (raw.startsWith("[")) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      } catch {
        return [];
      }
    }
    return raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && l.includes("|"))
      .map((l) => {
        const cols = l.split("|").map((c) => c.trim());
        return {
          question: cols[0] || "",
          options: [cols[1] || "", cols[2] || "", cols[3] || "", cols[4] || ""],
          answer: (cols[5] || "A").toUpperCase(),
          explanation: cols[6] || "",
        };
      })
      .filter((x) => x.question && x.options.every(Boolean));
  }, [dqBulkText]);

  const submitDailyQuizImport = async () => {
    if (parsedDqBulk.length === 0) {
      toast.error("Paste JSON or 'Question | A | B | C | D | AnswerLetter | Explanation'");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_daily_quiz", quizItems: parsedDqBulk }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Import failed");
      toast.success(`Added ${data.added} Daily Quiz Qs (${data.skipped} skipped)`);
      setDqBulkText("");
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
    } catch (err: any) {
      toast.error(err?.message || "Import failed");
    } finally {
      setSaving(false);
    }
  };

  const deleteDailyQuizItem = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/vocab?scope=daily_quiz&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setDailyQuizItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Quiz question deleted");
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/vocab", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Failed to load");
      setConfig(data.config);
      setItems(Array.isArray(data.items) ? data.items : []);
      setDailyQuizItems(Array.isArray(data.dailyQuizItems) ? data.dailyQuizItems : []);
    } catch (err: any) {
      toast.error(err?.message || "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (q) {
        const hay = `${item.term} ${item.meaning_en} ${item.meaning_hi} ${item.extra || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, typeFilter, search]);

  const saveConfig = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      setConfig(data.config);
      toast.success("Vocab remote config saved!");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.term.trim() || !form.meaning_en.trim()) {
      toast.error("Word and English meaning are required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          synonyms: form.synonyms_text
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          antonyms: form.antonyms_text
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      toast.success(form.id ? "Word updated!" : "Word added!");
      setForm(emptyForm());
      await loadAll();
      setTab("list");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const patchItem = async (id: string, patch: { active?: boolean; is_pinned?: boolean }) => {
    try {
      const res = await fetch("/api/admin/vocab", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Update failed");
      setItems((prev) => prev.map((x) => (x.id === id ? data.item : x)));
      toast.success("Updated");
    } catch (err: any) {
      toast.error(err?.message || "Update failed");
    }
  };

  const removeItem = async (id: string) => {
    if (!confirm("Delete this vocab entry?")) return;
    try {
      const res = await fetch(`/api/admin/vocab?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Deleted");
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  };

  if (loading && !config) {
    return (
      <div className="p-8 text-center text-slate-400">
        <RefreshCw className="mx-auto mb-2 h-6 w-6 animate-spin text-violet-400" />
        Loading Vocab Studio...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700/70 bg-slate-800/80 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg">
            <Languages className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Daily Vocab Studio</h1>
            <p className="text-xs text-slate-400">
              Idioms · One-Word Sub. · Synonyms/Antonyms · Zero-APK Native/WebView &amp; AdMob Control
            </p>
          </div>
        </div>
        <a
          href="/vocab"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Preview Web
        </a>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-700/70 pb-3">
        {[
          { id: "list" as TabId, label: `Vocab List (${items.length})`, icon: Languages },
          { id: "editor" as TabId, label: form.id ? "Edit Entry" : "Add New Entry", icon: PlusCircle },
          { id: "bulk" as TabId, label: "Bulk Import", icon: Upload },
          { id: "dailyquiz" as TabId, label: `Daily Quiz (${dailyQuizItems.length})`, icon: Layers },
          { id: "remote" as TabId, label: "Remote UI & Ads", icon: Sliders },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                tab === t.id ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "list" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-800/60 p-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            >
              <option value="all">All Sections</option>
              <option value="word">Today&apos;s Words</option>
              <option value="idiom">Idioms &amp; Phrases</option>
              <option value="ows">One-Word Sub.</option>
              <option value="syn_ant">Synonyms / Antonyms</option>
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search term or meaning..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-4"
              >
                <div className="flex items-start gap-3 flex-1 min-w-[240px]">
                  {item.image_url && /^https?:\/\//i.test(item.image_url) && (
                    <img
                      src={item.image_url}
                      alt={item.term}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover border border-slate-600"
                    />
                  )}
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase">
                      <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-violet-200">
                        {item.type === "word"
                          ? "Word"
                          : item.type === "idiom"
                          ? "Idiom"
                          : item.type === "ows"
                          ? "OWS"
                          : "Syn / Ant"}
                      </span>
                      {item.pos && (
                        <span className="rounded-full bg-slate-700 px-2 py-0.5 text-slate-300">
                          {item.pos}
                        </span>
                      )}
                      {item.is_pinned && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300">
                          PINNED
                        </span>
                      )}
                      {item.active === false && (
                        <span className="rounded-full bg-slate-600 px-2 py-0.5 text-slate-300">
                          HIDDEN
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-white">
                      {item.term}{" "}
                      {item.pronunciation_hi && (
                        <span className="text-xs font-medium text-sky-300">
                          {item.pronunciation_hi}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-200">{item.meaning_en}</p>
                    {item.meaning_hi && <p className="text-xs text-slate-400">{item.meaning_hi}</p>}
                    {(item.synonyms?.length || item.antonyms?.length || item.extra) && (
                      <p className="text-[11px] text-emerald-300">
                        {item.synonyms?.length ? `Syn: ${item.synonyms.join(", ")} ` : ""}
                        {item.antonyms?.length ? `· Ant: ${item.antonyms.join(", ")}` : ""}
                        {!item.synonyms?.length && !item.antonyms?.length ? item.extra : ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => patchItem(item.id, { active: item.active === false })}
                    className="rounded-lg bg-slate-700 p-1.5 text-slate-200 hover:bg-slate-600"
                    title="Show / Hide"
                  >
                    {item.active === false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => patchItem(item.id, { is_pinned: !item.is_pinned })}
                    className={`rounded-lg p-1.5 ${
                      item.is_pinned ? "bg-amber-500/25 text-amber-300" : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setForm({
                        id: item.id,
                        date: item.date || istToday(),
                        type: item.type,
                        category: item.category || "",
                        pos: item.pos || "",
                        term: item.term,
                        pronunciation_hi: item.pronunciation_hi || "",
                        ipa: item.ipa || "",
                        image_url: item.image_url || "",
                        meaning_en: item.meaning_en,
                        meaning_hi: item.meaning_hi || "",
                        synonyms_text: Array.isArray(item.synonyms) ? item.synonyms.join(", ") : "",
                        antonyms_text: Array.isArray(item.antonyms) ? item.antonyms.join(", ") : "",
                        trick: item.trick || "",
                        extra: item.extra || "",
                        example: item.example || "",
                        example_hi: item.example_hi || "",
                        exam_tag: item.exam_tag || "",
                        is_pinned: Boolean(item.is_pinned),
                        active: item.active !== false,
                      });
                      setTab("editor");
                    }}
                    className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-500"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "editor" && (
        <form
          onSubmit={saveItem}
          className="space-y-4 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Date (IST)</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Category</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as VocabType })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                <option value="word">Today&apos;s Word</option>
                <option value="idiom">Idiom &amp; Phrase</option>
                <option value="ows">One-Word Substitution</option>
                <option value="syn_ant">Synonym / Antonym</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Part of Speech</label>
              <input
                type="text"
                value={form.pos}
                onChange={(e) => setForm({ ...form, pos: e.target.value })}
                placeholder="Adj / Noun / Verb / Idiom"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Word / Idiom *</label>
              <input
                type="text"
                required
                value={form.term}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Hindi Pronunciation</label>
              <input
                type="text"
                value={form.pronunciation_hi}
                onChange={(e) => setForm({ ...form, pronunciation_hi: e.target.value })}
                placeholder="e.g. (बेनेवोलेंट)"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-sky-200"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">IPA Phonetics</label>
              <input
                type="text"
                value={form.ipa}
                onChange={(e) => setForm({ ...form, ipa: e.target.value })}
                placeholder="e.g. /bəˈnevələnt/"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Exam Tag</label>
              <input
                type="text"
                value={form.exam_tag}
                onChange={(e) => setForm({ ...form, exam_tag: e.target.value })}
                placeholder="SSC CGL / CHSL"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Custom Category Tag (optional, matches Custom Explore Tab)
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. roots, spelling, editorial"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-violet-200"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Example Hindi (optional)</label>
              <input
                type="text"
                value={form.example_hi}
                onChange={(e) => setForm({ ...form, example_hi: e.target.value })}
                placeholder="उदाहरण वाक्य का हिंदी अनुवाद"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="text-[11px] font-bold text-slate-400">Cover Illustration URL (optional)</label>
              <input
                type="url"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="https://doc.ssczone.com/vocab/..."
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            {form.image_url && /^https?:\/\//i.test(form.image_url) && (
              <img
                src={form.image_url}
                alt="Preview"
                className="mt-4 h-12 w-12 rounded-lg object-cover border border-slate-600"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Synonyms (comma-separated)</label>
              <input
                type="text"
                value={form.synonyms_text}
                onChange={(e) => setForm({ ...form, synonyms_text: e.target.value })}
                placeholder="Kind, Generous, Charitable"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-emerald-200"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Antonyms (comma-separated)</label>
              <input
                type="text"
                value={form.antonyms_text}
                onChange={(e) => setForm({ ...form, antonyms_text: e.target.value })}
                placeholder="Cruel, Selfish, Malevolent"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-rose-200"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400">Memory Trick / Mnemonic</label>
            <input
              type="text"
              value={form.trick}
              onChange={(e) => setForm({ ...form, trick: e.target.value })}
              placeholder="e.g. Bene (good) + Vol (wish) = wishing good for others"
              className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-amber-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">English Meaning *</label>
              <input
                type="text"
                required
                value={form.meaning_en}
                onChange={(e) => setForm({ ...form, meaning_en: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Hindi Meaning</label>
              <input
                type="text"
                value={form.meaning_hi}
                onChange={(e) => setForm({ ...form, meaning_hi: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Synonyms / Antonyms / Related</label>
              <input
                type="text"
                value={form.extra}
                onChange={(e) => setForm({ ...form, extra: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Example Sentence</label>
              <input
                type="text"
                value={form.example}
                onChange={(e) => setForm({ ...form, example: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex gap-4 text-xs font-bold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_pinned}
                onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                className="h-4 w-4 accent-amber-500"
              />
              Pin to top
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              Visible in App
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : form.id ? "Update Entry" : "Add Entry"}
          </button>
        </form>
      )}

      {tab === "bulk" && (
        <div className="space-y-4 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
          <div>
            <h2 className="text-base font-black text-white">Bulk Import (OWS, Idioms, Syn/Ant, Words)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Paste 500–5,000+ entries as either a <strong>JSON array</strong> OR one line per entry:{" "}
              <code className="text-violet-300">Term | English Meaning | Hindi Meaning | Trick | Example</code>. Duplicates auto-skip!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold text-slate-300">Default Category:</label>
            <select
              value={bulkType}
              onChange={(e) => setBulkType(e.target.value as VocabType)}
              className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-1.5 text-xs text-white"
            >
              <option value="ows">One-Word Substitution</option>
              <option value="idiom">Idioms &amp; Phrases</option>
              <option value="syn_ant">Synonyms &amp; Antonyms</option>
              <option value="word">Daily Words</option>
            </select>
            <span className="ml-auto rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold text-violet-300">
              {parsedBulk.length} ready to import
            </span>
          </div>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={12}
            placeholder={"Altruist | A selfless person who helps others | परोपकारी | Altru = All true help | She is an altruist.\nBreak the ice | Start a conversation in a tense setting | चुप्पी तोड़ना | Breaking frozen silence | A joke helped break the ice."}
            className="w-full rounded-xl border border-slate-600 bg-slate-950 p-3 font-mono text-xs text-slate-100 placeholder-slate-500"
          />
          <button
            type="button"
            onClick={submitBulkImport}
            disabled={saving || parsedBulk.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {saving ? "Importing..." : `Import ${parsedBulk.length} Entries`}
          </button>
        </div>
      )}

      {tab === "dailyquiz" && (
        <div className="space-y-4">
          {/* 1. Section Visibility & Header Controls */}
          {config && (
            <div className="rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-white">Daily Quiz Section Controls</h2>
                  <p className="text-xs text-slate-400">
                    Controls visibility, title &amp; subtitle inside Daily Vocab (web + app).
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.dailyQuizSection?.enabled !== false}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dailyQuizSection: {
                          enabled: e.target.checked,
                          title: config.dailyQuizSection?.title || "Daily Quiz",
                          subtitle:
                            config.dailyQuizSection?.subtitle ||
                            "Fresh daily vocabulary & grammar practice",
                          ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                        },
                      })
                    }
                    className="h-4 w-4 accent-violet-500"
                  />
                  Show Section
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={config.dailyQuizSection?.title || "Daily Quiz"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      dailyQuizSection: {
                        enabled: config.dailyQuizSection?.enabled !== false,
                        title: e.target.value,
                        subtitle: config.dailyQuizSection?.subtitle || "",
                        ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                      },
                    })
                  }
                  placeholder="Section Title"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={config.dailyQuizSection?.subtitle || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      dailyQuizSection: {
                        enabled: config.dailyQuizSection?.enabled !== false,
                        title: config.dailyQuizSection?.title || "Daily Quiz",
                        subtitle: e.target.value,
                        ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                      },
                    })
                  }
                  placeholder="Short Subtitle"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white sm:col-span-2"
                />
              </div>
              <button
                type="button"
                onClick={() => void saveDailyQuizSectionSettings()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Section Settings
              </button>
            </div>
          )}

          {/* 2. Load Real Questions from Question Bank (Pick 1–6 Topics) */}
          <div className="rounded-2xl border border-indigo-500/40 bg-slate-800/70 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-white">Load from Question Bank (English)</h2>
                <p className="text-xs text-slate-400">
                  Pick up to 6 topics (e.g. 3 topics × 5 Qs = 15 Qs) from live Supabase Question Bank.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadBankTopics()}
                disabled={loadingBankTopics}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingBankTopics ? "animate-spin" : ""}`} />
                Refresh Topics
              </button>
            </div>

            {bankTopics.length === 0 ? (
              <p className="text-xs text-slate-400">
                {loadingBankTopics ? "Loading Question Bank topics..." : "No topics loaded yet."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {bankTopics.map((t) => {
                  const picked = selectedTopicIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTopicSelection(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        picked
                          ? "border-indigo-400 bg-indigo-600 text-white"
                          : "border-slate-600 bg-slate-900 text-slate-300 hover:border-slate-400"
                      }`}
                    >
                      {picked && <Check className="h-3 w-3" />}
                      {t.title}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200">
                Questions per topic
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={perTopicCount}
                  onChange={(e) =>
                    setPerTopicCount(Math.max(1, Math.min(20, Number(e.target.value) || 5)))
                  }
                  className="w-16 rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-xs text-white"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExistingDq}
                  onChange={(e) => setReplaceExistingDq(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500"
                />
                Replace existing
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={randomPickDq}
                  onChange={(e) => setRandomPickDq(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500"
                />
                Random pick
              </label>
            </div>

            <button
              type="button"
              onClick={() => void pullDailyQuizFromBank()}
              disabled={saving || selectedTopicIds.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <BookOpen className="h-4 w-4" />
              {saving
                ? "Loading..."
                : `Load ${selectedTopicIds.length * perTopicCount} Qs (${selectedTopicIds.length} topic${
                    selectedTopicIds.length === 1 ? "" : "s"
                  } × ${perTopicCount})`}
            </button>
          </div>

          {/* 3. Add Single Question & Optional Bulk Paste */}
          <div className="rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-white">Add Question Manually</h2>
              <button
                type="button"
                onClick={() => setShowDqBulk((v) => !v)}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700"
              >
                {showDqBulk ? "Hide Bulk Paste" : "Bulk Paste JSON / Pipe"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <textarea
                rows={2}
                value={dqSingleDraft.question}
                onChange={(e) => setDqSingleDraft({ ...dqSingleDraft, question: e.target.value })}
                placeholder="Question text"
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white sm:col-span-2"
              />
              {([0, 1, 2, 3] as const).map((i) => (
                <input
                  key={i}
                  type="text"
                  value={dqSingleDraft.options[i]}
                  onChange={(e) => {
                    const nextOpts: [string, string, string, string] = [...dqSingleDraft.options] as [
                      string,
                      string,
                      string,
                      string,
                    ];
                    nextOpts[i] = e.target.value;
                    setDqSingleDraft({ ...dqSingleDraft, options: nextOpts });
                  }}
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              ))}
              <select
                value={dqSingleDraft.answerIndex}
                onChange={(e) =>
                  setDqSingleDraft({
                    ...dqSingleDraft,
                    answerIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                  })
                }
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value={0}>Correct Answer: A</option>
                <option value={1}>Correct Answer: B</option>
                <option value={2}>Correct Answer: C</option>
                <option value={3}>Correct Answer: D</option>
              </select>
              <input
                type="text"
                value={dqSingleDraft.explanation}
                onChange={(e) =>
                  setDqSingleDraft({ ...dqSingleDraft, explanation: e.target.value })
                }
                placeholder="Explanation (optional)"
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => void addSingleDailyQuizItem()}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-500 disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Question
            </button>

            {showDqBulk && (
              <div className="space-y-2 border-t border-slate-700 pt-3">
                <p className="text-xs text-slate-400">
                  Paste JSON array OR one line per question:{" "}
                  <code className="text-violet-300">
                    Question | OptA | OptB | OptC | OptD | A/B/C/D | Explanation
                  </code>
                </p>
                <textarea
                  value={dqBulkText}
                  onChange={(e) => setDqBulkText(e.target.value)}
                  rows={5}
                  placeholder="Synonym of Abate | Increase | Reduce | Build | Ignore | B | Abate means to reduce or lessen."
                  className="w-full rounded-xl border border-slate-600 bg-slate-950 p-3 font-mono text-xs text-slate-100 placeholder-slate-500"
                />
                <button
                  type="button"
                  onClick={submitDailyQuizImport}
                  disabled={saving || parsedDqBulk.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-500 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : `Import ${parsedDqBulk.length} Quiz Question(s)`}
                </button>
              </div>
            )}
          </div>

          {/* 4. Live Daily Quiz Questions Manager */}
          <div className="rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white">Live Daily Quiz Questions</h2>
                <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-extrabold text-indigo-300">
                  {dailyQuizItems.filter((x) => x.active !== false).length} active / {dailyQuizItems.length} total
                </span>
              </div>
              {dailyQuizItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => void clearAllDailyQuizItems()}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-900/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              )}
            </div>

            {dailyQuizItems.length === 0 ? (
              <p className="text-xs text-slate-400">
                No questions in Daily Quiz yet. Use &ldquo;Load from Question Bank&rdquo; or add manually above.
              </p>
            ) : (
              <div className="space-y-2">
                {dailyQuizItems.map((q, qi) => {
                  const isHidden = q.active === false;
                  const isEditing = editingDqId === q.id;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3 ${
                        isHidden
                          ? "border-slate-700/50 bg-slate-900/40 opacity-65"
                          : "border-slate-700 bg-slate-900/70"
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={dqEditDraft.question}
                            onChange={(e) =>
                              setDqEditDraft({ ...dqEditDraft, question: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {([0, 1, 2, 3] as const).map((i) => (
                              <input
                                key={i}
                                type="text"
                                value={dqEditDraft.options[i]}
                                onChange={(e) => {
                                  const nextOpts: [string, string, string, string] = [
                                    ...dqEditDraft.options,
                                  ] as [string, string, string, string];
                                  nextOpts[i] = e.target.value;
                                  setDqEditDraft({ ...dqEditDraft, options: nextOpts });
                                }}
                                className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                              />
                            ))}
                            <select
                              value={dqEditDraft.answerIndex}
                              onChange={(e) =>
                                setDqEditDraft({
                                  ...dqEditDraft,
                                  answerIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                                })
                              }
                              className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                            >
                              <option value={0}>Ans: A</option>
                              <option value={1}>Ans: B</option>
                              <option value={2}>Ans: C</option>
                              <option value={3}>Ans: D</option>
                            </select>
                            <input
                              type="text"
                              value={dqEditDraft.topic}
                              onChange={(e) =>
                                setDqEditDraft({ ...dqEditDraft, topic: e.target.value })
                              }
                              placeholder="Topic badge"
                              className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>
                          <input
                            type="text"
                            value={dqEditDraft.explanation}
                            onChange={(e) =>
                              setDqEditDraft({ ...dqEditDraft, explanation: e.target.value })
                            }
                            placeholder="Explanation"
                            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void saveEditDqItem()}
                              disabled={saving}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              <Save className="h-3.5 w-3.5" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDqId(null)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-bold text-slate-300"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 text-xs space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-black text-indigo-300">
                                Q{qi + 1}
                              </span>
                              {q.topic && (
                                <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  {q.topic}
                                </span>
                              )}
                              {q.exam_tag && (
                                <span className="text-[10px] text-slate-400">{q.exam_tag}</span>
                              )}
                              {isHidden && (
                                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                                  HIDDEN
                                </span>
                              )}
                            </div>
                            <p className="font-bold text-white">{q.question}</p>
                            <p className="text-slate-400">
                              {q.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(" · ")} —{" "}
                              <span className="text-emerald-400 font-bold">
                                Ans: {String.fromCharCode(65 + q.answerIndex)}
                              </span>
                            </p>
                            {q.explanation && (
                              <p className="text-[11px] text-slate-400/90 line-clamp-2">
                                {q.explanation}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void toggleDailyQuizItem(q)}
                              className="rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                              title={isHidden ? "Show" : "Hide"}
                            >
                              {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditDqItem(q)}
                              className="rounded-lg border border-sky-500/40 bg-sky-950/40 p-1.5 text-sky-300 hover:bg-sky-900/50"
                              title="Edit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteDailyQuizItem(q.id)}
                              className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-1.5 text-rose-300 hover:bg-rose-900/50"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "remote" && config && (() => {
        const tabs: VocabExploreTab[] = (config.exploreTabs || [])
          .slice()
          .sort((a, b) => a.order - b.order);
        const fc = config.flashcards || {
          enabled: true,
          defaultDeck: "all" as const,
          showHindiHint: false,
          showImage: true,
          showTrickOnBack: true,
          allowShuffle: true,
          cardLimit: 0,
        };
        const ps = config.practiceSection || {
          enabled: true,
          title: "Practice Questions",
          subtitle: "Solve topic-wise SSC English MCQs from Question Bank",
          subjectKey: "english",
          ctaLabel: "Open Topic Bank",
        };

        const updateTab = (idx: number, patch: Partial<VocabExploreTab>) => {
          const next = tabs.map((t, i) => (i === idx ? { ...t, ...patch } : t));
          setConfig({ ...config, exploreTabs: next });
        };

        const moveTab = (idx: number, dir: -1 | 1) => {
          const target = idx + dir;
          if (target < 0 || target >= tabs.length) return;
          const next = [...tabs];
          const [moved] = next.splice(idx, 1);
          next.splice(target, 0, moved);
          setConfig({
            ...config,
            exploreTabs: next.map((t, i) => ({ ...t, order: i })),
          });
        };

        return (
          <div className="space-y-5 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                <strong>100% Native &amp; Policy-Safe:</strong> Explore 6-grid, Today&apos;s Words scrollable feed, Flashcards, and Quiz all run natively inside the app (no WebView). Inline &amp; banner AdMob placements are safe and controlled right here.
              </span>
            </div>

            {/* 1. Header & Display Toggles */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
                <p className="text-xs font-extrabold text-slate-200">Header &amp; Content Options</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Header Title</label>
                    <input
                      type="text"
                      value={config.headerTitle}
                      onChange={(e) => setConfig({ ...config, headerTitle: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Subtitle</label>
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold pt-1">
                  {[
                    { key: "enabled" as const, label: "Module Enabled" },
                    { key: "showHindi" as const, label: "Show Hindi" },
                    { key: "showExamples" as const, label: "Show Examples" },
                    { key: "showTricks" as const, label: "Memory Tricks" },
                    { key: "showQuizButton" as const, label: "Quiz Shortcut" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 py-2 cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(config[item.key])}
                        onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                        className="h-4 w-4 accent-violet-500"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Ads Control */}
              <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
                <p className="text-xs font-extrabold text-amber-300">Vocab Ads Control (Native AdMob Only)</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  <strong>Setup:</strong> Pehle <code>/admin/mobile-app</code> mein Master AdMob ON + Unit IDs verify karein. Phir yaha se Vocab ki ads independent ON/OFF karein (policy-safe: quiz options se door, result/bottom/feed spacing safe).
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs font-bold">
                  {[
                    { key: "adEnabled" as const, label: "Master Vocab Ads Switch" },
                    { key: "adBannerEnabled" as const, label: "Bottom Banner (Hub & Feeds)" },
                    { key: "adQuizResultEnabled" as const, label: "Native Ad on Quiz Result" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(config[item.key])}
                        onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                        className="h-4 w-4 accent-amber-500"
                      />
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Inline Ad Every (N cards)</label>
                    <input
                      type="number"
                      min={4}
                      max={20}
                      value={config.adEvery}
                      onChange={(e) =>
                        setConfig({ ...config, adEvery: Math.min(20, Math.max(4, Number(e.target.value) || 6)) })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Flashcard Ad Every (0=OFF)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={config.adFlashcardEvery ?? 0}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          adFlashcardEvery: Math.min(30, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Explore 6-Grid Builder */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-violet-400" />
                  <p className="text-sm font-extrabold text-white">Explore Section — 6 Grid Tabs</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    Cards 1–3 = Row 1 · Cards 4–6 = Row 2 · Save dabana zaroori hai
                  </span>
                  <button
                    type="button"
                    onClick={saveConfig}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-violet-500 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Grid"}
                  </button>
                </div>
              </div>

              {/* Miniature Live 2x3 Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl border border-slate-700/70 bg-slate-950/70 p-2.5">
                {tabs.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 ${
                      t.enabled ? "border-slate-700 bg-slate-800/80" : "border-slate-800 bg-slate-900/40 opacity-45"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: t.accentColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">{t.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{t.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                {tabs.map((t, idx) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-black text-white"
                          style={{ backgroundColor: t.accentColor }}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-xs font-extrabold text-white">{t.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveTab(idx, -1)}
                          className="rounded-md bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 disabled:opacity-35"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === tabs.length - 1}
                          onClick={() => moveTab(idx, 1)}
                          className="rounded-md bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 disabled:opacity-35"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <label className="inline-flex items-center gap-1.5 ml-1 text-[11px] font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={t.enabled}
                            onChange={(e) => updateTab(idx, { enabled: e.target.checked })}
                            className="h-3.5 w-3.5 accent-emerald-500"
                          />
                          On
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        value={t.title}
                        onChange={(e) => updateTab(idx, { title: e.target.value })}
                        placeholder="Tab Title"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={t.subtitle}
                        onChange={(e) => updateTab(idx, { subtitle: e.target.value })}
                        placeholder="Short Subtitle"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                      <select
                        value={t.action}
                        onChange={(e) => updateTab(idx, { action: e.target.value as VocabTabAction })}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      >
                        {ACTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={t.icon}
                        onChange={(e) => updateTab(idx, { icon: e.target.value as VocabTabIcon })}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic} value={ic}>
                            Icon: {ic}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1">
                        {COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateTab(idx, { accentColor: hex })}
                            className={`h-5 w-5 rounded-full border-2 ${
                              t.accentColor.toLowerCase() === hex.toLowerCase()
                                ? "border-white scale-110"
                                : "border-transparent"
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {t.action === "custom" && (
                        <input
                          type="text"
                          value={t.categoryKey || ""}
                          onChange={(e) => updateTab(idx, { categoryKey: e.target.value })}
                          placeholder="Category tag (e.g. roots)"
                          className="ml-auto rounded-lg border border-violet-500/50 bg-slate-900 px-2.5 py-1 text-xs text-violet-200"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Advanced Flashcards Control */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-400" />
                <p className="text-sm font-extrabold text-white">Flashcards Deck Controls</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-400">Default Starting Deck</label>
                  <select
                    value={fc.defaultDeck}
                    onChange={(e) =>
                      setConfig({ ...config, flashcards: { ...fc, defaultDeck: e.target.value as any } })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="all">All Vocabulary</option>
                    <option value="word">Today&apos;s Words</option>
                    <option value="idiom">Idioms &amp; Phrases</option>
                    <option value="ows">One-Word Sub.</option>
                    <option value="syn_ant">Syn &amp; Antonyms</option>
                    <option value="saved">Saved Bookmarks</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400">Card Limit (0 = All)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={fc.cardLimit}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        flashcards: { ...fc, cardLimit: Math.max(0, Number(e.target.value) || 0) },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-bold">
                {[
                  { key: "enabled" as const, label: "Deck Enabled" },
                  { key: "showImage" as const, label: "Show Image" },
                  { key: "showHindiHint" as const, label: "Front Hindi Hint" },
                  { key: "showTrickOnBack" as const, label: "Trick on Back" },
                  { key: "allowShuffle" as const, label: "Allow Shuffle" },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 py-2 cursor-pointer"
                  >
                    <span>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(fc[opt.key])}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          flashcards: { ...fc, [opt.key]: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-violet-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* 5. Daily Auto-Rotate & Per-Category Limits (Works immediately in App & Web!) */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div>
                <p className="text-sm font-extrabold text-white">Daily Auto-Rotate &amp; Batch Limits (Zero-APK Live!)</p>
                <p className="text-[11px] text-slate-400">
                  Large OWS / Idiom / Syn-Ant lists rotate automatically every day at 12:00 AM IST. Pinned items always stay on top.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <div className="sm:col-span-1">
                  <label className="text-[11px] font-bold text-slate-400">Rotation Mode</label>
                  <select
                    value={config.rotation?.mode || "daily_random"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        rotation: {
                          mode: e.target.value as VocabRotationMode,
                          dailyLimits: config.rotation?.dailyLimits || { word: 10, idiom: 15, ows: 15, syn_ant: 15 },
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="daily_random">Daily Random (IST)</option>
                    <option value="newest">Newest First</option>
                    <option value="full">Full List (All)</option>
                  </select>
                </div>
                {(
                  [
                    { key: "word", label: "Words / Day (0=All)" },
                    { key: "idiom", label: "Idioms / Day" },
                    { key: "ows", label: "OWS / Day" },
                    { key: "syn_ant", label: "Syn-Ant / Day" },
                  ] as const
                ).map((lim) => (
                  <div key={lim.key}>
                    <label className="text-[11px] font-bold text-slate-400">{lim.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={config.rotation?.dailyLimits?.[lim.key] ?? (lim.key === "word" ? 10 : 15)}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          rotation: {
                            mode: config.rotation?.mode || "daily_random",
                            dailyLimits: {
                              ...(config.rotation?.dailyLimits || { word: 10, idiom: 15, ows: 15, syn_ant: 15 }),
                              [lim.key]: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                            },
                          },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 6. Daily Quiz Section Config (Below 2nd 3-Grid!) */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-white">Daily Quiz Section (Below 2nd 3-Grid)</p>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.dailyQuizSection?.enabled !== false}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dailyQuizSection: {
                          enabled: e.target.checked,
                          title: config.dailyQuizSection?.title || "Daily Quiz",
                          subtitle: config.dailyQuizSection?.subtitle || "Fresh daily vocabulary & grammar practice",
                          ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                        },
                      })
                    }
                    className="h-4 w-4 accent-violet-500"
                  />
                  Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={config.dailyQuizSection?.title || "Daily Quiz"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      dailyQuizSection: {
                        enabled: config.dailyQuizSection?.enabled !== false,
                        title: e.target.value,
                        subtitle: config.dailyQuizSection?.subtitle || "",
                        ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                      },
                    })
                  }
                  placeholder="Section Title"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={config.dailyQuizSection?.subtitle || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      dailyQuizSection: {
                        enabled: config.dailyQuizSection?.enabled !== false,
                        title: config.dailyQuizSection?.title || "Daily Quiz",
                        subtitle: e.target.value,
                        ctaLabel: config.dailyQuizSection?.ctaLabel || "Start Quiz",
                      },
                    })
                  }
                  placeholder="Short Subtitle"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white sm:col-span-2"
                />
              </div>
            </div>

            {/* 7. Bottom Practice Questions Section */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-sky-400" />
                  <p className="text-sm font-extrabold text-white">Below-Grid Practice Questions (Question Bank)</p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ps.enabled}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        practiceSection: { ...ps, enabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-sky-500"
                  />
                  Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  value={ps.title}
                  onChange={(e) =>
                    setConfig({ ...config, practiceSection: { ...ps, title: e.target.value } })
                  }
                  placeholder="Section Title"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={ps.subtitle}
                  onChange={(e) =>
                    setConfig({ ...config, practiceSection: { ...ps, subtitle: e.target.value } })
                  }
                  placeholder="Subtitle"
                  className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white sm:col-span-2"
                />
                <select
                  value={ps.subjectKey}
                  onChange={(e) =>
                    setConfig({ ...config, practiceSection: { ...ps, subjectKey: e.target.value } })
                  }
                  className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="english">English</option>
                  <option value="quant">Quant</option>
                  <option value="reasoning">Reasoning</option>
                  <option value="ga">GA / GK</option>
                </select>
              </div>
              <input
                type="text"
                value={ps.ctaLabel}
                onChange={(e) =>
                  setConfig({ ...config, practiceSection: { ...ps, ctaLabel: e.target.value } })
                }
                placeholder="CTA Button Label"
                className="w-full sm:w-64 rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <button
              onClick={saveConfig}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save All Remote Controls & Ads"}
            </button>
          </div>
        );
      })()}
    </div>
  );
}
