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

        // If user already granted permission, ensure subscription is synced silently
        if (Notification.permission === "granted") {
          const existing = await reg.pushManager.getSubscription();
          if (!existing) {
            const created = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(json.publicKey) as BufferSource,
            });
            await fetch("/api/web-push/subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                subscription: created.toJSON(),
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
    <div className="fixed bottom-20 left-3 right-3 z-50 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Bell className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-extrabold text-slate-900">
                Daily SSC Quiz &amp; Exam Alerts
              </p>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss notification prompt"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {doneMsg ? (
              <p className="mt-1 text-xs font-semibold text-emerald-700">{doneMsg}</p>
            ) : (
              <>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Receive free daily quizzes, new PYQ papers, and SSC exam notices right in your notification bar.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleEnable()}
                    disabled={subscribing}
                    className="rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-60"
                  >
                    {subscribing ? "Enabling..." : "Allow Alerts"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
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
