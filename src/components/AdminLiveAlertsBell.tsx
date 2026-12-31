"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Globe, Smartphone } from "lucide-react";

interface LiveAlertItem {
  id: string;
  totalLive15m: number;
  appLive15m: number;
  webLive15m: number;
  threshold: number;
  message: string;
  triggeredAt: string;
  read: boolean;
  appPushSent: number;
  webPushSent: number;
}

interface LiveAlertPayload {
  appLive15m: number;
  webLive15m: number;
  totalLive15m: number;
  threshold: number;
  unreadCount: number;
  alerts: LiveAlertItem[];
}

export default function AdminLiveAlertsBell() {
  const [data, setData] = useState<LiveAlertPayload | null>(null);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/live-alerts", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as LiveAlertPayload;
      setData(json);
    } catch {}
  }, []);

  useEffect(() => {
    void loadAlerts();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadAlerts();
      }
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, [loadAlerts]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const markAllRead = async () => {
    try {
      const res = await fetch("/api/admin/live-alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                unreadCount: 0,
                alerts: prev.alerts.map((a) => ({ ...a, read: true })),
              }
            : prev
        );
      }
    } catch {}
  };

  const unread = data?.unreadCount || 0;
  const totalLive = data?.totalLive15m ?? 0;
  const appLive = data?.appLive15m ?? 0;
  const webLive = data?.webLive15m ?? 0;
  const threshold = data?.threshold ?? 5;
  const isHot = totalLive >= threshold;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`relative inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
          isHot || unread > 0
            ? "border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
            : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
        }`}
        title={`Live active users in last 15m (App: ${appLive}, Web: ${webLive}). Alert threshold: ${threshold}+`}
      >
        <Bell className="h-3.5 w-3.5" />
        <span className="tabular-nums">{totalLive} Live</span>
        {unread > 0 && (
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed right-3 top-14 z-50 w-80 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-700 bg-slate-900 p-3.5 text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <p className="text-xs font-black text-white">Realtime Live Alerts</p>
              <p className="text-[10px] text-slate-400">
                Triggers whenever App + Web reaches {threshold}+ active
              </p>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-emerald-800/50 bg-emerald-950/30 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                <Smartphone className="h-3 w-3" />
                App Live (15m)
              </div>
              <p className="mt-0.5 text-lg font-black text-white tabular-nums">{appLive}</p>
            </div>
            <div className="rounded-xl border border-sky-800/50 bg-sky-950/30 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold text-sky-300">
                <Globe className="h-3 w-3" />
                Web Live (15m)
              </div>
              <p className="mt-0.5 text-lg font-black text-white tabular-nums">{webLive}</p>
            </div>
          </div>

          <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-0.5">
            {(data?.alerts || []).length === 0 ? (
              <p className="py-4 text-center text-[11px] text-slate-400">
                No {threshold}+ live user alerts yet.
              </p>
            ) : (
              (data?.alerts || []).slice(0, 8).map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-2.5 text-[11px] ${
                    a.read
                      ? "border-slate-800 bg-slate-800/40 text-slate-300"
                      : "border-amber-500/40 bg-amber-950/30 text-amber-100"
                  }`}
                >
                  <p className="font-bold leading-snug">{a.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {new Date(a.triggeredAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {a.appPushSent + a.webPushSent > 0
                      ? ` · Pushed (${a.appPushSent} app, ${a.webPushSent} web)`
                      : ""}
                  </p>
                </div>
              ))
            )}
          </div>

          <Link
            href="/admin/mobile-app"
            onClick={() => setOpen(false)}
            className="mt-3 block rounded-xl bg-indigo-600 py-2 text-center text-[11px] font-bold text-white hover:bg-indigo-700"
          >
            Open Live Telemetry
          </Link>
        </div>
      )}
    </div>
  );
}
