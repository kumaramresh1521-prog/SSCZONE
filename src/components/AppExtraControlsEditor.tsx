"use client";

import React from "react";
import { Send, Sliders, Search } from "lucide-react";
import type {
  AccountRowsControlConfig,
  CommunityBannerConfig,
  HomeHeaderControlConfig,
} from "@/lib/mobile-app-config";

export default function AppExtraControlsEditor({
  homeHeaderControl,
  communityBanner,
  accountRowsControl,
  onChangeHomeHeader,
  onChangeCommunity,
  onChangeAccountRows,
}: {
  homeHeaderControl: HomeHeaderControlConfig;
  communityBanner: CommunityBannerConfig;
  accountRowsControl: AccountRowsControlConfig;
  onChangeHomeHeader: (next: HomeHeaderControlConfig) => void;
  onChangeCommunity: (next: CommunityBannerConfig) => void;
  onChangeAccountRows: (next: AccountRowsControlConfig) => void;
}) {
  return (
    <div className="space-y-4">
      {/* 1. Home Search Placeholder & Ticker Tap Control */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Home Search &amp; Ticker Control
              </h2>
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                v1.2.34+
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Show/hide the Home ticker strip, make it clickable, and edit the English/Hindi search placeholder.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onChangeHomeHeader({
                ...homeHeaderControl,
                showTicker: !homeHeaderControl.showTicker,
              })
            }
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              homeHeaderControl.showTicker !== false
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            Ticker: {homeHeaderControl.showTicker !== false ? "ON" : "HIDDEN"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ticker Tap Action
            </label>
            <select
              value={homeHeaderControl.tickerActionType || "none"}
              onChange={(e) =>
                onChangeHomeHeader({
                  ...homeHeaderControl,
                  tickerActionType: e.target.value as HomeHeaderControlConfig["tickerActionType"],
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="none">None (Display only)</option>
              <option value="papers">Open PYQ Papers</option>
              <option value="vocab">Open Daily Vocab</option>
              <option value="current_affairs">Open Current Affairs (Native)</option>
              <option value="daily_quiz">Open Daily Quiz</option>
              <option value="url">Open In-App WebView URL</option>
              <option value="external_url">Open External Browser (Chrome)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ticker URL (for URL actions only)
            </label>
            <input
              type="text"
              value={homeHeaderControl.tickerActionTarget || ""}
              onChange={(e) =>
                onChangeHomeHeader({ ...homeHeaderControl, tickerActionTarget: e.target.value })
              }
              placeholder="https://ssczone.com/..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Search Placeholder (English)
            </label>
            <input
              type="text"
              value={homeHeaderControl.searchPlaceholderEn || ""}
              onChange={(e) =>
                onChangeHomeHeader({ ...homeHeaderControl, searchPlaceholderEn: e.target.value })
              }
              placeholder="Search words, dictionary, papers, Qs, notes, CA…"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Search Placeholder (Hindi)
            </label>
            <input
              type="text"
              value={homeHeaderControl.searchPlaceholderHi || ""}
              onChange={(e) =>
                onChangeHomeHeader({ ...homeHeaderControl, searchPlaceholderHi: e.target.value })
              }
              placeholder="शब्द, पेपर, प्रश्न, नोट्स, करंट अफेयर्स खोजें…"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* 2. Account Screen Community Banner (Telegram / WhatsApp / YouTube) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-sky-600" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Account Community Banner (Telegram / WhatsApp / YouTube)
              </h2>
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                v1.2.34+
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Show a clean join card inside the Account tab pointing to your real Telegram, WhatsApp, or YouTube channel.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeCommunity({ ...communityBanner, enabled: !communityBanner.enabled })
            }
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              communityBanner.enabled
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            {communityBanner.enabled ? "ON (LIVE)" : "OFF (HIDDEN)"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Badge
            </label>
            <input
              type="text"
              value={communityBanner.badge || ""}
              onChange={(e) => onChangeCommunity({ ...communityBanner, badge: e.target.value })}
              placeholder="COMMUNITY"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Title
            </label>
            <input
              type="text"
              value={communityBanner.title || ""}
              onChange={(e) => onChangeCommunity({ ...communityBanner, title: e.target.value })}
              placeholder="Join SSCZone Telegram Channel"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Button Label
            </label>
            <input
              type="text"
              value={communityBanner.buttonLabel || ""}
              onChange={(e) =>
                onChangeCommunity({ ...communityBanner, buttonLabel: e.target.value })
              }
              placeholder="Join Now"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subtitle
            </label>
            <input
              type="text"
              value={communityBanner.subtitle || ""}
              onChange={(e) => onChangeCommunity({ ...communityBanner, subtitle: e.target.value })}
              placeholder="Daily quizzes, notes PDFs & instant SSC exam alerts."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Theme Color
            </label>
            <select
              value={communityBanner.theme || "blue"}
              onChange={(e) =>
                onChangeCommunity({
                  ...communityBanner,
                  theme: e.target.value as CommunityBannerConfig["theme"],
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="blue">Telegram Blue</option>
              <option value="emerald">WhatsApp Green</option>
              <option value="rose">YouTube Red</option>
              <option value="indigo">Royal Indigo</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Channel / Group URL (must start with https://)
            </label>
            <input
              type="text"
              value={communityBanner.url || ""}
              onChange={(e) => onChangeCommunity({ ...communityBanner, url: e.target.value })}
              placeholder="https://t.me/your_channel"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* 3. Account Menu Rows Visibility */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-purple-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Account Menu Rows Visibility
          </h2>
          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-black uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
            v1.2.34+
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Toggle which optional rows appear inside the Account tab.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(
            [
              { key: "showShareApp", label: "Share App" },
              { key: "showRateUs", label: "Rate Us" },
              { key: "showOtherApps", label: "Our Other Apps" },
              { key: "showSendSuggestion", label: "Send Suggestion" },
            ] as const
          ).map((row) => {
            const on = accountRowsControl[row.key] !== false;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() =>
                  onChangeAccountRows({ ...accountRowsControl, [row.key]: !on })
                }
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  on
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                <span>{row.label}</span>
                <span>{on ? "ON" : "OFF"}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
