"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Newspaper,
  RefreshCw,
  DownloadCloud,
  Sliders,
  Layers,
  PlusCircle,
  CheckCircle2,
  EyeOff,
  Pin,
  Star,
  Trash2,
  Edit3,
  Zap,
  ExternalLink,
  Smartphone,
  Globe,
  ShieldCheck,
  Save,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type {
  CaCategoryConfig,
  CaCategoryId,
  CaNewsGroup,
  CaNewsSource,
  CurrentAffairsCard,
  CurrentAffairsConfig,
} from "@/lib/current-affairs-store";

type AdminTab = "queue" | "editor" | "news" | "remote" | "categories";

const getIstToday = () => {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

interface DraftForm {
  id?: string;
  date: string;
  category: CaCategoryId;
  source_name: string;
  source_url: string;
  image_url: string;
  summary_en: string;
  summary_hi: string;
  title_en: string;
  title_hi: string;
  bullets_en: string;
  bullets_hi: string;
  static_gk_en: string;
  static_gk_hi: string;
  ssc_score: number;
  status: "draft" | "approved" | "skipped";
  is_pinned: boolean;
  is_high_impact: boolean;
  mcq_q_en: string;
  mcq_q_hi: string;
  mcq_opt_0: string;
  mcq_opt_1: string;
  mcq_opt_2: string;
  mcq_opt_3: string;
  mcq_ans: 0 | 1 | 2 | 3;
  mcq_note: string;
}

const emptyForm = (defaultDate = getIstToday()): DraftForm => ({
  date: defaultDate,
  category: "national_gk",
  source_name: "SSCZone Editorial",
  source_url: "",
  image_url: "",
  summary_en: "",
  summary_hi: "",
  title_en: "",
  title_hi: "",
  bullets_en: "",
  bullets_hi: "",
  static_gk_en: "",
  static_gk_hi: "",
  ssc_score: 92,
  status: "approved",
  is_pinned: false,
  is_high_impact: true,
  mcq_q_en: "",
  mcq_q_hi: "",
  mcq_opt_0: "",
  mcq_opt_1: "",
  mcq_opt_2: "",
  mcq_opt_3: "",
  mcq_ans: 0,
  mcq_note: "",
});

export default function AdminCurrentAffairsPage() {
  const [tab, setTab] = useState<AdminTab>("queue");
  const [loading, setLoading] = useState(true);
  const [fetchingRss, setFetchingRss] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [exportingQuiz, setExportingQuiz] = useState(false);

  const [config, setConfig] = useState<CurrentAffairsConfig | null>(null);
  const [cards, setCards] = useState<CurrentAffairsCard[]>([]);

  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "draft" | "skipped">("all");
  const [dateFilter, setDateFilter] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<DraftForm>(() => emptyForm());
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/current-affairs", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load Current Affairs");
      }
      setConfig(data.config);
      setCards(Array.isArray(data.cards) ? data.cards : []);
    } catch (err: any) {
      toast.error(err?.message || "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const counts = useMemo(() => {
    const approved = cards.filter((c) => c.status === "approved").length;
    const draft = cards.filter((c) => c.status === "draft").length;
    const skipped = cards.filter((c) => c.status === "skipped").length;
    const withMcq = cards.filter((c) => c.status === "approved" && c.mcq?.options?.length === 4).length;
    return { total: cards.length, approved, draft, skipped, withMcq };
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (dateFilter && c.date !== dateFilter) return false;
      if (catFilter !== "all" && c.category !== catFilter) return false;
      if (q) {
        const hay = `${c.title_en} ${c.title_hi || ""} ${c.source_name} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, statusFilter, dateFilter, catFilter, search]);

  const catLabel = useCallback(
    (id: string) => config?.categories.find((x) => x.id === id)?.label || id,
    [config]
  );

  const handleSaveConfig = async (nextConfig?: CurrentAffairsConfig) => {
    const payload = nextConfig || config;
    if (!payload) return;
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/current-affairs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      setConfig(data.config);
      toast.success("Remote Current Affairs config saved!");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleFetchRss = async () => {
    setFetchingRss(true);
    try {
      const res = await fetch("/api/admin/current-affairs/fetch", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Fetch failed");
      toast.success(
        `Added ${data.addedCount} draft(s) · Skipped ${data.skippedLowScore} low-score, ${data.skippedDuplicate} dup`
      );
      await loadAll();
      if (data.addedCount > 0) setStatusFilter("draft");
    } catch (err: any) {
      toast.error(err?.message || "RSS fetch failed");
    } finally {
      setFetchingRss(false);
    }
  };

  const handleQuickPatch = async (
    id: string,
    patch: { status?: "draft" | "approved" | "skipped"; is_pinned?: boolean; is_high_impact?: boolean }
  ) => {
    try {
      const res = await fetch("/api/admin/current-affairs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Update failed");
      setCards((prev) => prev.map((c) => (c.id === id ? data.card : c)));
      toast.success("Updated");
    } catch (err: any) {
      toast.error(err?.message || "Update failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this Current Affairs card permanently?")) return;
    try {
      const res = await fetch(`/api/admin/current-affairs?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Delete failed");
      setCards((prev) => prev.filter((c) => c.id !== id));
      toast.success("Deleted");
    } catch (err: any) {
      toast.error(err?.message || "Delete failed");
    }
  };

  const handleEditCard = (card: CurrentAffairsCard) => {
    setForm({
      id: card.id,
      date: card.date,
      category: card.category,
      source_name: card.source_name || "",
      source_url: card.source_url || "",
      image_url: card.image_url || "",
      summary_en: card.summary_en || "",
      summary_hi: card.summary_hi || "",
      title_en: card.title_en || "",
      title_hi: card.title_hi || "",
      bullets_en: (card.bullets_en || []).join("\n"),
      bullets_hi: (card.bullets_hi || []).join("\n"),
      static_gk_en: card.static_gk_en || "",
      static_gk_hi: card.static_gk_hi || "",
      ssc_score: card.ssc_score ?? 90,
      status: card.status,
      is_pinned: Boolean(card.is_pinned),
      is_high_impact: Boolean(card.is_high_impact),
      mcq_q_en: card.mcq?.q_en || "",
      mcq_q_hi: card.mcq?.q_hi || "",
      mcq_opt_0: card.mcq?.options?.[0] || "",
      mcq_opt_1: card.mcq?.options?.[1] || "",
      mcq_opt_2: card.mcq?.options?.[2] || "",
      mcq_opt_3: card.mcq?.options?.[3] || "",
      mcq_ans: card.mcq?.ans ?? 0,
      mcq_note: card.mcq?.note || "",
    });
    setTab("editor");
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title_en.trim()) {
      toast.error("English headline is required");
      return;
    }
    setSavingCard(true);
    try {
      const hasMcq =
        form.mcq_q_en.trim() &&
        form.mcq_opt_0.trim() &&
        form.mcq_opt_1.trim() &&
        form.mcq_opt_2.trim() &&
        form.mcq_opt_3.trim();

      const res = await fetch("/api/admin/current-affairs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id,
          date: form.date,
          category: form.category,
          source_name: form.source_name,
          source_url: form.source_url,
          image_url: form.image_url,
          summary_en: form.summary_en,
          summary_hi: form.summary_hi,
          title_en: form.title_en,
          title_hi: form.title_hi,
          bullets_en: form.bullets_en,
          bullets_hi: form.bullets_hi,
          static_gk_en: form.static_gk_en,
          static_gk_hi: form.static_gk_hi,
          ssc_score: Number(form.ssc_score) || 90,
          status: form.status,
          is_pinned: form.is_pinned,
          is_high_impact: form.is_high_impact,
          mcq: hasMcq
            ? {
                q_en: form.mcq_q_en.trim(),
                q_hi: form.mcq_q_hi.trim() || undefined,
                options: [
                  form.mcq_opt_0.trim(),
                  form.mcq_opt_1.trim(),
                  form.mcq_opt_2.trim(),
                  form.mcq_opt_3.trim(),
                ],
                ans: form.mcq_ans,
                note: form.mcq_note.trim() || undefined,
              }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Save failed");
      toast.success(form.id ? "Card updated!" : "Card published!");
      setForm(emptyForm(form.date));
      await loadAll();
      setTab("queue");
    } catch (err: any) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSavingCard(false);
    }
  };

  const handleExportQuiz = async () => {
    setExportingQuiz(true);
    try {
      const payload = dateFilter
        ? { date: dateFilter, title: `Current Affairs Quiz (${dateFilter})` }
        : { title: `Current Affairs Quiz (${getIstToday()})` };
      const res = await fetch("/api/admin/current-affairs/export-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Export failed");
      toast.success(data.message || `Exported ${data.exportedCount} MCQs!`);
    } catch (err: any) {
      toast.error(err?.message || "Export failed");
    } finally {
      setExportingQuiz(false);
    }
  };

  const patchConfig = (patch: Partial<CurrentAffairsConfig>) => {
    setConfig((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const patchCategory = (idx: number, patch: Partial<CaCategoryConfig>) => {
    if (!config) return;
    const nextCats = [...config.categories];
    nextCats[idx] = { ...nextCats[idx], ...patch };
    setConfig({ ...config, categories: nextCats });
  };

  const patchNewsSource = (idx: number, patch: Partial<CaNewsSource>) => {
    if (!config) return;
    const next = [...(config.newsSources || [])];
    next[idx] = { ...next[idx], ...patch };
    setConfig({ ...config, newsSources: next });
  };

  const moveNewsSource = (fromIdx: number, toIdx: number) => {
    if (!config) return;
    const arr = [...(config.newsSources || [])];
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) return;
    const [picked] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, picked);
    setConfig({ ...config, newsSources: arr });
  };

  const addNewsSource = () => {
    if (!config) return;
    setConfig({
      ...config,
      newsSources: [
        ...(config.newsSources || []),
        {
          id: `ns_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: "New Source",
          shortCode: "NS",
          subtitle: "External newspaper or official portal",
          url: "https://",
          group: "national",
          color: "sky",
          active: true,
        },
      ],
    });
  };

  const removeNewsSource = (idx: number) => {
    if (!config) return;
    const next = [...(config.newsSources || [])];
    next.splice(idx, 1);
    setConfig({ ...config, newsSources: next });
  };

  if (loading && !config) {
    return (
      <div className="p-8 text-center text-slate-400">
        <RefreshCw className="mx-auto mb-2 h-6 w-6 animate-spin text-indigo-400" />
        Loading Current Affairs Studio...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700/70 bg-slate-800/80 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow-lg">
            <Newspaper className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white">
              Current Affairs Studio (SSC Edition)
            </h1>
            <p className="text-xs text-slate-400">
              PIB / RBI / The Hindu RSS Drafts · 10 Exam Categories · Zero-APK Native/WebView Remote Control
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/current-affairs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Preview Web
          </a>
          <button
            onClick={handleFetchRss}
            disabled={fetchingRss}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-sky-500 disabled:opacity-60"
          >
            <DownloadCloud className={`h-4 w-4 ${fetchingRss ? "animate-bounce" : ""}`} />
            {fetchingRss ? "Fetching Official Feeds..." : "Fetch Official Feeds"}
          </button>
          <button
            onClick={handleExportQuiz}
            disabled={exportingQuiz || counts.withMcq === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {exportingQuiz ? "Exporting..." : `Export Quiz (${dateFilter || "All"} · ${counts.withMcq})`}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Total Cards", val: counts.total, cls: "text-white" },
          { label: "Approved Live", val: counts.approved, cls: "text-emerald-400" },
          { label: "Draft Queue", val: counts.draft, cls: "text-amber-400" },
          { label: "Hidden / Skipped", val: counts.skipped, cls: "text-slate-400" },
          { label: "With Verified MCQ", val: counts.withMcq, cls: "text-sky-400" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-slate-700/60 bg-slate-800/60 px-4 py-3"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{s.label}</p>
            <p className={`mt-1 text-2xl font-black ${s.cls}`}>{s.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-700/70 pb-3">
        {[
          { id: "queue" as AdminTab, label: "Queue & Archive", icon: Newspaper },
          { id: "editor" as AdminTab, label: form.id ? "Edit Card" : "Publish New Card", icon: PlusCircle },
          { id: "news" as AdminTab, label: `News Sources (${config?.newsSources?.length || 0})`, icon: Globe },
          { id: "remote" as AdminTab, label: "Remote UI & Ads", icon: Sliders },
          { id: "categories" as AdminTab, label: "10 Categories", icon: Layers },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                active
                  ? "bg-indigo-600 text-white shadow"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Queue & Archive */}
      {tab === "queue" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-800/60 p-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            >
              <option value="all">All Status</option>
              <option value="approved">Approved Live</option>
              <option value="draft">Draft Queue</option>
              <option value="skipped">Hidden / Skipped</option>
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter("")}
                className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
              >
                Clear Date
              </button>
            )}
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            >
              <option value="all">All Categories</option>
              {config?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search headline or source..."
              className="min-w-[200px] flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          <div className="space-y-3">
            {filteredCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                No cards match this filter. Click <strong>Fetch Official Feeds</strong> or{" "}
                <strong>Publish New Card</strong>.
              </div>
            ) : (
              filteredCards.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-700/70 bg-slate-800/70 p-4 transition hover:border-slate-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider">
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            c.status === "approved"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : c.status === "draft"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-slate-600/40 text-slate-300"
                          }`}
                        >
                          {c.status}
                        </span>
                        <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-indigo-300">
                          {catLabel(c.category)}
                        </span>
                        <span className="rounded-full bg-slate-700 px-2 py-0.5 text-slate-200">
                          {c.date}
                        </span>
                        <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-sky-300">
                          SSC Score: {c.ssc_score}
                        </span>
                        {c.is_pinned && (
                          <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-300">
                            PINNED
                          </span>
                        )}
                        {c.is_high_impact && (
                          <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-rose-300">
                            ★ HIGH IMPACT
                          </span>
                        )}
                        {c.mcq && (
                          <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-teal-300">
                            MCQ READY
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-extrabold text-white">{c.title_en}</h3>
                      {c.title_hi && <p className="text-xs text-slate-300">{c.title_hi}</p>}

                      {c.bullets_en?.length > 0 && (
                        <ul className="list-disc pl-5 text-xs text-slate-300 space-y-0.5">
                          {c.bullets_en.slice(0, 3).map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400">
                        <span>Source: {c.source_name}</span>
                        {c.static_gk_en && (
                          <span className="text-indigo-300">Static GK: {c.static_gk_en}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.status !== "approved" ? (
                        <button
                          onClick={() => handleQuickPatch(c.id, { status: "approved" })}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      ) : (
                        <button
                          onClick={() => handleQuickPatch(c.id, { status: "skipped" })}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-600"
                        >
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </button>
                      )}
                      <button
                        onClick={() => handleQuickPatch(c.id, { is_pinned: !c.is_pinned })}
                        title="Pin to top"
                        className={`rounded-lg p-1.5 ${
                          c.is_pinned
                            ? "bg-amber-500/25 text-amber-300"
                            : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          handleQuickPatch(c.id, { is_high_impact: !c.is_high_impact })
                        }
                        title="High Impact"
                        className={`rounded-lg p-1.5 ${
                          c.is_high_impact
                            ? "bg-rose-500/25 text-rose-300"
                            : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleEditCard(c)}
                        title="Edit card"
                        className="rounded-lg bg-indigo-600/80 p-1.5 text-white hover:bg-indigo-500"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
                        title="Delete card"
                        className="rounded-lg bg-rose-600/80 p-1.5 text-white hover:bg-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Publish / Edit Card */}
      {tab === "editor" && (
        <form
          onSubmit={handleSaveCard}
          className="space-y-5 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <h2 className="text-base font-black text-white">
              {form.id ? "Edit Current Affairs Update" : "Publish New Current Affairs Update"}
            </h2>
            <button
              type="button"
              onClick={() => setForm(emptyForm())}
              className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-600"
            >
              Reset Form
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Date (IST)</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as CaCategoryId })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                {config?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                <option value="approved">Approved Live</option>
                <option value="draft">Draft</option>
                <option value="skipped">Hidden</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">SSC Score (0–100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.ssc_score}
                onChange={(e) => setForm({ ...form, ssc_score: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Source Name</label>
              <input
                type="text"
                value={form.source_name}
                onChange={(e) => setForm({ ...form, source_name: e.target.value })}
                placeholder="PIB India / RBI / SSCZone Editorial"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Reference URL (Optional)</label>
              <input
                type="url"
                value={form.source_url}
                onChange={(e) => setForm({ ...form, source_url: e.target.value })}
                placeholder="https://www.pib.gov.in/..."
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Cover Image URL (Optional — shown at top in Scroll mode)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://.../banner.jpg"
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                {form.image_url && /^https?:\/\//i.test(form.image_url) && (
                  <img
                    src={form.image_url}
                    alt="Preview"
                    className="h-9 w-14 shrink-0 rounded-md border border-slate-600 object-cover"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Headline (English) *</label>
              <input
                type="text"
                required
                value={form.title_en}
                onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Headline (Hindi)</label>
              <input
                type="text"
                value={form.title_hi}
                onChange={(e) => setForm({ ...form, title_hi: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Short Overview / Context — English (Optional)
              </label>
              <textarea
                rows={2}
                value={form.summary_en}
                onChange={(e) => setForm({ ...form, summary_en: e.target.value })}
                placeholder="1–2 line quick summary shown above key points..."
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Short Overview / Context — Hindi (Optional)
              </label>
              <textarea
                rows={2}
                value={form.summary_hi}
                onChange={(e) => setForm({ ...form, summary_hi: e.target.value })}
                placeholder="मुख्य बिंदुओं के ऊपर संक्षिप्त विवरण..."
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                3 Key Bullet Points — English (1 per line)
              </label>
              <textarea
                rows={4}
                value={form.bullets_en}
                onChange={(e) => setForm({ ...form, bullets_en: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                3 Key Bullet Points — Hindi (1 per line)
              </label>
              <textarea
                rows={4}
                value={form.bullets_hi}
                onChange={(e) => setForm({ ...form, bullets_hi: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">Static GK Box (English)</label>
              <input
                type="text"
                value={form.static_gk_en}
                onChange={(e) => setForm({ ...form, static_gk_en: e.target.value })}
                placeholder="HQ: New Delhi · Est: 1958 · Article 148"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">Static GK Box (Hindi)</label>
              <input
                type="text"
                value={form.static_gk_hi}
                onChange={(e) => setForm({ ...form, static_gk_hi: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_pinned}
                onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                className="h-4 w-4 accent-amber-500"
              />
              Pin to top of Feed
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_high_impact}
                onChange={(e) => setForm({ ...form, is_high_impact: e.target.checked })}
                className="h-4 w-4 accent-rose-500"
              />
              Mark as ★ High Impact (SSC CGL/CHSL)
            </label>
          </div>

          {/* Optional 1-Tap MCQ */}
          <div className="rounded-xl border border-teal-500/30 bg-teal-950/20 p-4 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
              1-Tap Revision MCQ (Optional — Also used for Attempt Quiz & Weekly Export)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Question (English)"
                value={form.mcq_q_en}
                onChange={(e) => setForm({ ...form, mcq_q_en: e.target.value })}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Question (Hindi, optional)"
                value={form.mcq_q_hi}
                onChange={(e) => setForm({ ...form, mcq_q_hi: e.target.value })}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              {([0, 1, 2, 3] as const).map((idx) => {
                const key = `mcq_opt_${idx}` as "mcq_opt_0" | "mcq_opt_1" | "mcq_opt_2" | "mcq_opt_3";
                return (
                  <input
                    key={idx}
                    type="text"
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                );
              })}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={form.mcq_ans}
                onChange={(e) => setForm({ ...form, mcq_ans: Number(e.target.value) as 0 | 1 | 2 | 3 })}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input
                type="text"
                placeholder="Short explanation note (optional)"
                value={form.mcq_note}
                onChange={(e) => setForm({ ...form, mcq_note: e.target.value })}
                className="sm:col-span-2 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingCard}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingCard ? "Saving..." : form.id ? "Update Card" : "Publish Card"}
          </button>
        </form>
      )}

      {/* TAB: News Sources (Drag & Drop Reordering + Zero-APK Control) */}
      {tab === "news" && config && (
        <div className="space-y-4 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
            <div>
              <h2 className="text-base font-black text-white">
                News Tab Sources (Drag &amp; Drop Order)
              </h2>
              <p className="text-xs text-slate-400">
                Drag the grip handle (or use ↑/↓) to reorder how newspapers appear inside the app&apos;s News tab. Links open safely in the external browser (0 copyright / 0 iframe issues).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showNewsTab !== false}
                  onChange={(e) => patchConfig({ showNewsTab: e.target.checked })}
                  className="h-4 w-4 accent-emerald-500"
                />
                Show News Tab
              </label>
              <button
                type="button"
                onClick={addNewsSource}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-sky-500"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Add Source
              </button>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" /> {savingConfig ? "Saving..." : "Save Order & List"}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {(config.newsSources || []).map((src, idx) => (
              <div
                key={src.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIdx !== idx) setDragOverIdx(idx);
                }}
                onDragLeave={() => setDragOverIdx((cur) => (cur === idx ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    moveNewsSource(dragIdx, idx);
                  }
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                className={`rounded-xl border p-3 transition ${
                  dragOverIdx === idx && dragIdx !== idx
                    ? "border-sky-400 bg-sky-950/40 ring-1 ring-sky-400"
                    : dragIdx === idx
                    ? "border-indigo-500 bg-slate-900 opacity-60"
                    : "border-slate-700 bg-slate-900/70"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    className="flex cursor-grab items-center text-slate-400 hover:text-white active:cursor-grabbing"
                    title="Drag to reorder"
                  >
                    <GripVertical className="h-5 w-5" />
                  </div>
                  <input
                    type="checkbox"
                    checked={src.active !== false}
                    onChange={(e) => patchNewsSource(idx, { active: e.target.checked })}
                    className="h-4 w-4 accent-emerald-500"
                    title="Show / Hide"
                  />
                  <input
                    type="text"
                    value={src.shortCode}
                    maxLength={3}
                    onChange={(e) =>
                      patchNewsSource(idx, { shortCode: e.target.value.toUpperCase().slice(0, 3) })
                    }
                    placeholder="TH"
                    className="w-12 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-center text-xs font-black text-white"
                  />
                  <input
                    type="text"
                    value={src.name}
                    onChange={(e) => patchNewsSource(idx, { name: e.target.value })}
                    placeholder="Publication Name"
                    className="min-w-[140px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <select
                    value={src.group}
                    onChange={(e) => patchNewsSource(idx, { group: e.target.value as CaNewsGroup })}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <option value="official">Official Govt</option>
                    <option value="editorial">Editorial</option>
                    <option value="economy">Economy</option>
                    <option value="national">National</option>
                  </select>
                  <select
                    value={src.color}
                    onChange={(e) => patchNewsSource(idx, { color: e.target.value as any })}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <option value="amber">Amber</option>
                    <option value="indigo">Indigo</option>
                    <option value="sky">Sky</option>
                    <option value="rose">Rose</option>
                    <option value="emerald">Emerald</option>
                    <option value="teal">Teal</option>
                    <option value="violet">Violet</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveNewsSource(idx, idx - 1)}
                      className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === (config.newsSources?.length || 0) - 1}
                      onClick={() => moveNewsSource(idx, idx + 1)}
                      className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNewsSource(idx)}
                      className="rounded-lg bg-rose-600/80 p-1.5 text-white hover:bg-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 pl-7 sm:grid-cols-2">
                  <input
                    type="text"
                    value={src.subtitle}
                    onChange={(e) => patchNewsSource(idx, { subtitle: e.target.value })}
                    placeholder="Short SSC hint (e.g. Best for editorials & RC)"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-200"
                  />
                  <input
                    type="url"
                    value={src.url}
                    onChange={(e) => patchNewsSource(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-sky-300"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Remote UI & Ads */}
      {tab === "remote" && config && (
        <div className="space-y-5 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>
              <strong>AdMob Policy Safeguard:</strong> Inline ads (300×250) run{" "}
              <strong>only in Native mode</strong>. If you switch the app to{" "}
              <strong>WebView Mode</strong>, the Android app automatically turns OFF AdMob inside
              that screen to prevent Google policy violations.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-2">
              <p className="text-xs font-extrabold text-slate-300">App Render Mode (Zero APK Update)</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => patchConfig({ renderMode: "native" })}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
                    config.renderMode === "native"
                      ? "border-indigo-500 bg-indigo-600/25 text-white"
                      : "border-slate-700 bg-slate-800 text-slate-400"
                  }`}
                >
                  <Smartphone className="h-4 w-4" /> Native Cards (Ads OK)
                </button>
                <button
                  type="button"
                  onClick={() => patchConfig({ renderMode: "webview" })}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
                    config.renderMode === "webview"
                      ? "border-sky-500 bg-sky-600/25 text-white"
                      : "border-slate-700 bg-slate-800 text-slate-400"
                  }`}
                >
                  <Globe className="h-4 w-4" /> Live WebView (0 Ads)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400">Screen Header Title</label>
                <input
                  type="text"
                  value={config.headerTitle}
                  onChange={(e) => patchConfig({ headerTitle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Daily Quota</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={config.dailyQuota}
                    onChange={(e) => patchConfig({ dailyQuota: Number(e.target.value) || 10 })}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Ad Every (N)</label>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={config.adEvery}
                    onChange={(e) => patchConfig({ adEvery: Number(e.target.value) || 6 })}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400">Auto-Approve ≥</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.autoApproveOfficialScore}
                    onChange={(e) =>
                      patchConfig({ autoApproveOfficialScore: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-500">
                Set Auto-Approve to <code>0</code> for manual editorial review before publishing.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[
              { key: "enabled" as const, label: "Module Enabled" },
              { key: "showCalendar" as const, label: "Show Calendar Strip" },
              { key: "showBullets" as const, label: "3-Bullet Format" },
              { key: "showHeroArt" as const, label: "Header Visual Strip" },
              { key: "showStaticGk" as const, label: "Show Static GK Box" },
              { key: "showNewsTab" as const, label: "Show News Tab (Sources)" },
              { key: "showMcq" as const, label: "Show 1-Tap MCQ" },
              { key: "adEnabled" as const, label: "Native Inline Ad (300×250)" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2.5 text-xs font-bold cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(config[item.key])}
                  onChange={(e) => patchConfig({ [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>
            ))}
          </div>

          <button
            onClick={() => handleSaveConfig()}
            disabled={savingConfig}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingConfig ? "Saving..." : "Save Remote UI & Ad Config"}
          </button>
        </div>
      )}

      {/* TAB 4: 10 Categories */}
      {tab === "categories" && config && (
        <div className="space-y-4 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {config.categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3"
              >
                <input
                  type="checkbox"
                  checked={cat.active}
                  onChange={(e) => patchCategory(idx, { active: e.target.checked })}
                  className="h-4 w-4 accent-emerald-500"
                />
                <div className="grid flex-1 grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cat.label}
                    onChange={(e) => patchCategory(idx, { label: e.target.value })}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <input
                    type="text"
                    value={cat.hindiLabel}
                    onChange={(e) => patchCategory(idx, { hindiLabel: e.target.value })}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
                  />
                </div>
                <span className="hidden sm:inline font-mono text-[10px] text-slate-500">
                  {cat.id}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => handleSaveConfig()}
            disabled={savingConfig}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingConfig ? "Saving..." : "Save 10 Categories"}
          </button>
        </div>
      )}
    </div>
  );
}
