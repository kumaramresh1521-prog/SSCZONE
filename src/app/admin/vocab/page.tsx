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
  Smartphone,
  Globe,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import type { VocabConfig, VocabItem, VocabType } from "@/lib/vocab-store";

type TabId = "list" | "editor" | "remote";

interface FormState {
  id?: string;
  date: string;
  type: VocabType;
  pos: string;
  term: string;
  meaning_en: string;
  meaning_hi: string;
  trick: string;
  extra: string;
  example: string;
  is_pinned: boolean;
  active: boolean;
}

const istToday = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const emptyForm = (): FormState => ({
  date: istToday(),
  type: "idiom",
  pos: "Idiom",
  term: "",
  meaning_en: "",
  meaning_hi: "",
  trick: "",
  extra: "",
  example: "",
  is_pinned: false,
  active: true,
});

export default function AdminVocabPage() {
  const [tab, setTab] = useState<TabId>("list");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<VocabConfig | null>(null);
  const [items, setItems] = useState<VocabItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<"all" | VocabType>("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(() => emptyForm());

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/vocab", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Failed to load");
      setConfig(data.config);
      setItems(Array.isArray(data.items) ? data.items : []);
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
        body: JSON.stringify(form),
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
              <option value="all">All Types</option>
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
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase">
                    <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-violet-200">
                      {item.type === "idiom" ? "Idiom" : item.type === "ows" ? "OWS" : "Syn / Ant"}
                    </span>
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
                  <h3 className="text-sm font-extrabold text-white">{item.term}</h3>
                  <p className="text-xs text-slate-200">{item.meaning_en}</p>
                  {item.meaning_hi && <p className="text-xs text-slate-400">{item.meaning_hi}</p>}
                  {item.extra && <p className="text-[11px] text-emerald-300">{item.extra}</p>}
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
                        pos: item.pos || "",
                        term: item.term,
                        meaning_en: item.meaning_en,
                        meaning_hi: item.meaning_hi || "",
                        trick: item.trick || "",
                        extra: item.extra || "",
                        example: item.example || "",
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

          <div>
            <label className="text-[11px] font-bold text-slate-400">Memory Trick / Mnemonic</label>
            <input
              type="text"
              value={form.trick}
              onChange={(e) => setForm({ ...form, trick: e.target.value })}
              placeholder="e.g. Pragmatic = Practical (both start with Pra)"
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

      {tab === "remote" && config && (
        <div className="space-y-5 rounded-2xl border border-slate-700/70 bg-slate-800/70 p-5">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>
              <strong>AdMob Policy Safeguard:</strong> Inline 300×250 ads only run in{" "}
              <strong>Native Mode</strong>. Switching to <strong>WebView Mode</strong> turns OFF ads automatically inside the Vocab screen.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-2">
              <p className="text-xs font-extrabold text-slate-300">App Render Mode</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, renderMode: "native" })}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
                    config.renderMode === "native"
                      ? "border-violet-500 bg-violet-600/25 text-white"
                      : "border-slate-700 bg-slate-800 text-slate-400"
                  }`}
                >
                  <Smartphone className="h-4 w-4" /> Native (Ads OK)
                </button>
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, renderMode: "webview" })}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
                    config.renderMode === "webview"
                      ? "border-sky-500 bg-sky-600/25 text-white"
                      : "border-slate-700 bg-slate-800 text-slate-400"
                  }`}
                >
                  <Globe className="h-4 w-4" /> WebView (0 Ads)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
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
                  <label className="text-[11px] font-bold text-slate-400">Ad Every (N cards)</label>
                  <input
                    type="number"
                    min={4}
                    max={20}
                    value={config.adEvery}
                    onChange={(e) => setConfig({ ...config, adEvery: Math.max(4, Number(e.target.value) || 6) })}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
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
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs font-bold">
            {[
              { key: "enabled" as const, label: "Module Enabled" },
              { key: "showDateStrip" as const, label: "Date Archive Strip" },
              { key: "showTricks" as const, label: "Memory Tricks" },
              { key: "showQuizButton" as const, label: "Quick Quiz Button" },
              { key: "showHindi" as const, label: "Show Hindi Meaning" },
              { key: "showExamples" as const, label: "Show Examples" },
              { key: "adEnabled" as const, label: "Native Inline Ad (300×250)" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2.5 cursor-pointer"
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

          <button
            onClick={saveConfig}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Remote UI & Ad Config"}
          </button>
        </div>
      )}
    </div>
  );
}
