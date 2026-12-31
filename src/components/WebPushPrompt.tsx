"use client";

import React, { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";

const DISMISS_KEY = "ssczone_web_push_dismissed_at";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function WebPushPrompt() {
  const [visible, setVisible] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [publicKey, setPublicKey] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    let promptTimer: ReturnType<typeof setTimeout> | undefined;
    async function init() {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }

      try {
        const res = await fetch("/api/web-push/public-key", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!json?.enabled || !json?.publicKey) return;

        // Register Service Worker quietly so future subscriptions/pushes work immediately
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (!mounted) return;
        setPublicKey(json.publicKey);

        // If user already granted permission, ensure subscription is synced silently (links logged-in userId/isAdmin too)
        if (Notification.permission === "granted") {
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(json.publicKey) as BufferSource,
            });
          }
          const syncFlag = "ssczone_web_push_synced_ts";
          const lastSync = Number(window.sessionStorage.getItem(syncFlag) || "0");
          if (!lastSync || Date.now() - lastSync > 10 * 60 * 1000) {
            window.sessionStorage.setItem(syncFlag, String(Date.now()));
            await fetch("/api/web-push/subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                subscription: sub.toJSON(),
                pagePath: window.location.pathname,
              }),
            });
          }
          return;
        }

        if (Notification.permission === "denied") return;

        const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) || "0");
        if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
          return;
        }

        // Wait a few seconds before showing soft non-intrusive invite
        promptTimer = setTimeout(() => {
          if (mounted && Notification.permission === "default") {
            setVisible(true);
          }
        }, 4500);
      } catch {
        // Non-fatal; never disrupt browsing
      }
    }

    void init();
    return () => {
      mounted = false;
      if (promptTimer) clearTimeout(promptTimer);
    };
  }, []);

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setVisible(false);
  };

  const handleEnable = async () => {
    if (!publicKey || subscribing) return;
    setSubscribing(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        handleDismiss();
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }

      const saveRes = await fetch("/api/web-push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          pagePath: window.location.pathname,
        }),
      });

      if (saveRes.ok) {
        setDoneMsg("Alerts enabled! You will get SSC updates even when browser is closed.");
        setTimeout(() => setVisible(false), 2600);
      } else {
        setVisible(false);
      }
    } catch {
      setVisible(false);
    } finally {
      setSubscribing(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 left-3 right-3 z-50 sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-md">
      <div className="rounded-3xl border-2 border-blue-200 bg-white p-5 sm:p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-blue-100">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
            <Bell className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-base sm:text-lg font-black leading-snug text-slate-900">
                Daily SSC Quiz &amp; Exam Alerts
              </p>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss notification prompt"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {doneMsg ? (
              <p className="mt-2 text-sm font-bold text-emerald-700 leading-relaxed">{doneMsg}</p>
            ) : (
              <>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600 font-medium">
                  Get daily Current Affairs, Vocab Quizzes, new PYQ papers &amp; important SSC notices right in your notification bar.
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleEnable()}
                    disabled={subscribing}
                    className="flex-1 min-h-[44px] rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                  >
                    {subscribing ? "Enabling..." : "Allow Alerts"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="min-h-[44px] rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    Not Now
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
