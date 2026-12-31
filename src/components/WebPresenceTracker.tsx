"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "ssczone_web_presence_sid";
const HEARTBEAT_MS = 120 * 1000;

function getOrCreateSessionId(): string {
  try {
    let sid = window.sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `w_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export default function WebPresenceTracker() {
  const pathname = usePathname();
  const lastSentAtRef = useRef(0);
  const lastPathRef = useRef("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentPath = pathname || "/";
    if (currentPath.startsWith("/admin")) return;

    const sendHeartbeat = (forcePathChange = false) => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!forcePathChange && now - lastSentAtRef.current < 45 * 1000) return;
      if (forcePathChange && lastPathRef.current === currentPath && now - lastSentAtRef.current < 45 * 1000) {
        return;
      }
      lastSentAtRef.current = now;
      lastPathRef.current = currentPath;

      const sessionId = getOrCreateSessionId();
      void fetch("/api/web-presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, pagePath: currentPath }),
        keepalive: true,
      }).catch(() => {});
    };

    const timer = setTimeout(() => sendHeartbeat(true), 1800);
    const interval = setInterval(() => sendHeartbeat(false), HEARTBEAT_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") sendHeartbeat(false);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname]);

  return null;
}
