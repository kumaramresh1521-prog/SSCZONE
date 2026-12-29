"use client";

import React from "react";
import { ArrowUp, ArrowDown, Eye, EyeOff, RotateCcw } from "lucide-react";
import {
  DEFAULT_BUILTIN_STUDY_MODULES,
  type BuiltInStudyModuleConfig,
  type CustomStudyModuleColor,
  type StudyModulesControlConfig,
} from "@/lib/mobile-app-config";

const COLOR_OPTIONS: Array<{ value: CustomStudyModuleColor; label: string; dot: string }> = [
  { value: "green", label: "Green", dot: "bg-emerald-500" },
  { value: "blue", label: "Blue", dot: "bg-blue-500" },
  { value: "purple", label: "Purple", dot: "bg-purple-500" },
  { value: "orange", label: "Orange", dot: "bg-orange-500" },
  { value: "teal", label: "Teal", dot: "bg-teal-500" },
  { value: "yellow", label: "Yellow", dot: "bg-amber-500" },
  { value: "pink", label: "Pink", dot: "bg-pink-500" },
];

export default function StudyModulesEditor({
  config,
  onChange,
}: {
  config: StudyModulesControlConfig;
  onChange: (next: StudyModulesControlConfig) => void;
}) {
  const items = Array.isArray(config?.items) && config.items.length > 0
    ? config.items
    : DEFAULT_BUILTIN_STUDY_MODULES;

  const updateItem = (idx: number, patch: Partial<BuiltInStudyModuleConfig>) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChange({ ...config, items: next });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...config, items: next });
  };

  const resetDefaults = () => {
    onChange({
      ...config,
      sectionSubtitle: "Live sync with SSCZone",
      items: DEFAULT_BUILTIN_STUDY_MODULES.map((d) => ({ ...d })),
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Built-in Study Modules (Position, Text &amp; Visibility)
            </h2>
            <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
              v1.2.33+
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Reorder positions, rename titles/subtitles, override badges, pick colors, switch half/full width, or hide any of the 9 built-in Study Modules cards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Order
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...config, enabled: !config.enabled })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              config.enabled
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            {config.enabled ? "ON (REMOTE)" : "OFF (DEFAULT)"}
          </button>
        </div>
      </div>

      {!config.enabled && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Abhi <strong>OFF (DEFAULT)</strong> hai — app apne built-in order aur labels dikhaega. Order/edits save karke <strong>ON (REMOTE)</strong> karo (latest app build par apply hoga).
        </div>
      )}

      <div className="mt-4 max-w-md">
        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Section Subtitle
        </label>
        <input
          type="text"
          value={config.sectionSubtitle ?? "Live sync with SSCZone"}
          onChange={(e) => onChange({ ...config, sectionSubtitle: e.target.value })}
          placeholder="Live sync with SSCZone"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <div className="mt-4 space-y-3">
        {items.map((mod, idx) => {
          const colorDot = COLOR_OPTIONS.find((c) => c.value === mod.color)?.dot || "bg-blue-500";
          return (
            <div
              key={mod.id}
              className={`rounded-xl border p-3.5 transition ${
                mod.visible !== false
                  ? "border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-950/60"
                  : "border-dashed border-slate-300 bg-slate-100/60 opacity-65 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-black text-white dark:bg-slate-100 dark:text-slate-900">
                    {idx + 1}
                  </span>
                  <span className={`h-2.5 w-2.5 rounded-full ${colorDot}`} />
                  <span className="text-xs font-black text-slate-800 dark:text-white">
                    {mod.id}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(mod.fullWidth)}
                      onChange={(e) => updateItem(idx, { fullWidth: e.target.checked })}
                      className="h-3.5 w-3.5 rounded accent-indigo-600"
                    />
                    Full Width
                  </label>
                  <button
                    type="button"
                    onClick={() => updateItem(idx, { visible: mod.visible === false })}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      mod.visible !== false
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                    }`}
                  >
                    {mod.visible !== false ? (
                      <>
                        <Eye className="h-3 w-3" /> Shown
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" /> Hidden
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    title="Move Up"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    title="Move Down"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Title</label>
                  <input
                    type="text"
                    value={mod.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Subtitle</label>
                  <input
                    type="text"
                    value={mod.subtitle}
                    onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Badge (Blank = Auto)</label>
                  <input
                    type="text"
                    value={mod.badge || ""}
                    onChange={(e) => updateItem(idx, { badge: e.target.value })}
                    placeholder="Auto live count"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-500">Color</label>
                  <select
                    value={mod.color}
                    onChange={(e) => updateItem(idx, { color: e.target.value as CustomStudyModuleColor })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {COLOR_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
