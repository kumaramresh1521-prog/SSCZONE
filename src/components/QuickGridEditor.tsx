"use client";

import React from "react";
import { ArrowUp, ArrowDown, Plus, Trash2, LayoutGrid } from "lucide-react";
import type {
  QuickGridConfig,
  QuickGridTile,
  QuickGridColorPreset,
  QuickGridActionType,
} from "@/lib/mobile-app-config";

const COLOR_OPTIONS: Array<{ value: QuickGridColorPreset; label: string; swatch: string }> = [
  { value: "amber", label: "Amber", swatch: "bg-amber-200 border-amber-400" },
  { value: "sky", label: "Sky", swatch: "bg-sky-200 border-sky-400" },
  { value: "teal", label: "Teal", swatch: "bg-teal-200 border-teal-400" },
  { value: "indigo", label: "Indigo", swatch: "bg-indigo-200 border-indigo-400" },
  { value: "emerald", label: "Emerald", swatch: "bg-emerald-200 border-emerald-400" },
  { value: "violet", label: "Violet", swatch: "bg-violet-200 border-violet-400" },
  { value: "rose", label: "Rose", swatch: "bg-rose-200 border-rose-400" },
];

const ACTION_OPTIONS: Array<{ value: QuickGridActionType; label: string }> = [
  { value: "daily_quiz", label: "Daily Quiz Calendar Hub" },
  { value: "current_affairs", label: "Current Affairs (Feed)" },
  { value: "ca_quiz", label: "Current Affairs Quiz" },
  { value: "vocab", label: "Daily Vocab Capsule" },
  { value: "notes", label: "Important Notes" },
  { value: "papers", label: "PYQ Papers" },
  { value: "speed_test", label: "Speed Test" },
  { value: "question_bank", label: "Question Bank" },
  { value: "syllabus", label: "Syllabus Tracker" },
  { value: "ncert_books", label: "NCERT Books (WebView)" },
  { value: "ncert_mcqs", label: "NCERT MCQs (WebView)" },
  { value: "tools", label: "Tools Hub" },
  { value: "url", label: "Custom WebView URL" },
];

const ICON_OPTIONS = [
  "calendar",
  "newspaper",
  "help-circle",
  "languages",
  "book-open",
  "book",
  "zap",
  "check-square",
  "target",
  "award",
  "briefcase",
  "file-text",
  "layers",
  "sparkles",
];

interface QuickGridEditorProps {
  heading: string;
  description: string;
  grid: QuickGridConfig;
  onChange: (next: QuickGridConfig) => void;
}

export default function QuickGridEditor({
  heading,
  description,
  grid,
  onChange,
}: QuickGridEditorProps) {
  const patchTile = (idx: number, patch: Partial<QuickGridTile>) => {
    const items = [...grid.items];
    items[idx] = { ...items[idx], ...patch };
    onChange({ ...grid, items });
  };

  const moveTile = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= grid.items.length) return;
    const items = [...grid.items];
    const [picked] = items.splice(idx, 1);
    items.splice(target, 0, picked);
    onChange({ ...grid, items });
  };

  const addTile = () => {
    onChange({
      ...grid,
      items: [
        ...grid.items,
        {
          id: `tile_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          title: "New\nTile",
          subtitle: "Tap to open",
          badge: "NEW",
          icon: "sparkles",
          colorPreset: "indigo",
          actionType: "url",
          actionTarget: "https://ssczone.com/ncert?embed=app",
          visible: true,
        },
      ],
    });
  };

  const removeTile = (idx: number) => {
    onChange({ ...grid, items: grid.items.filter((_, i) => i !== idx) });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{heading}</h3>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
              ZERO-APK LIVE
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={grid.enabled !== false}
            onChange={(e) => onChange({ ...grid, enabled: e.target.checked })}
            className="h-4 w-4 accent-indigo-600"
          />
          <span>Enabled</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="sm:col-span-2">
          <label className="font-bold text-slate-600 dark:text-slate-300">Section Heading</label>
          <input
            value={grid.title}
            onChange={(e) => onChange({ ...grid, title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div>
          <label className="font-bold text-slate-600 dark:text-slate-300">Columns</label>
          <select
            value={grid.columns}
            onChange={(e) =>
              onChange({ ...grid, columns: Number(e.target.value) === 2 ? 2 : 3 })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value={3}>3 Columns (Compact 3×2)</option>
            <option value={2}>2 Columns (Wide Tiles)</option>
          </select>
        </div>
      </div>

      <div className="space-y-2.5">
        {grid.items.map((tile, idx) => (
          <div
            key={tile.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2 dark:border-slate-700 dark:bg-slate-800/50"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={tile.visible !== false}
                  onChange={(e) => patchTile(idx, { visible: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
                <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                  Tile #{idx + 1} · {tile.title.replace(/\n/g, " ")}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveTile(idx, -1)}
                  disabled={idx === 0}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveTile(idx, 1)}
                  disabled={idx === grid.items.length - 1}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeTile(idx)}
                  className="rounded p-1 text-rose-500 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Title (\\n = 2 lines)</label>
                <input
                  value={tile.title.replace(/\n/g, "\\n")}
                  onChange={(e) =>
                    patchTile(idx, { title: e.target.value.replace(/\\n/g, "\n") })
                  }
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Subtitle</label>
                <input
                  value={tile.subtitle || ""}
                  onChange={(e) => patchTile(idx, { subtitle: e.target.value })}
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Badge (Optional)</label>
                <input
                  value={tile.badge || ""}
                  placeholder="NEW / LIVE"
                  onChange={(e) => patchTile(idx, { badge: e.target.value })}
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Color Preset</label>
                <select
                  value={tile.colorPreset}
                  onChange={(e) =>
                    patchTile(idx, { colorPreset: e.target.value as QuickGridColorPreset })
                  }
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {COLOR_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Icon</label>
                <select
                  value={tile.icon}
                  onChange={(e) => patchTile(idx, { icon: e.target.value })}
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Click Action</label>
                <select
                  value={tile.actionType}
                  onChange={(e) =>
                    patchTile(idx, { actionType: e.target.value as QuickGridActionType })
                  }
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {ACTION_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">
                  Target URL (for WebView / Custom)
                </label>
                <input
                  value={tile.actionTarget || ""}
                  placeholder="https://ssczone.com/..."
                  onChange={(e) => patchTile(idx, { actionTarget: e.target.value })}
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addTile}
        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        Add New Tile (Zero APK Rebuild!)
      </button>
    </div>
  );
}
