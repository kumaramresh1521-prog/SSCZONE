"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Smartphone, X, ArrowRight } from "lucide-react";

const STORAGE_KEY = "ssczone_top_app_strip_dismissed_v1";
const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.ssczone.app";

export default function AppAnnouncementStrip() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "1") {
        setVisible(false);
        return;
      }
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  // Keep /blog, /admin, /download-app, and /take-test completely clean
  if (
    !visible ||
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/blog") ||
    pathname.startsWith("/download-app") ||
    pathname.startsWith("/take-test")
  ) {
    return null;
  }

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
  };

  return (
    <div className="w-full bg-gradient-to-r from-[#0F1B3D] via-[#172A63] to-[#0F766E] text-white border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
        <Link
          href="/download-app"
          className="flex items-center gap-2 min-w-0 font-semibold hover:opacity-95 transition-opacity"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-400/20 text-emerald-300 shrink-0">
            <Smartphone className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">
            <strong className="font-black text-amber-300">SSCZone App</strong>{" "}
            <span className="hidden sm:inline text-slate-200">
              is live on Google Play — PYQs, Daily Vocab, Current Affairs &amp; Speed Tests free
            </span>
            <span className="sm:hidden text-slate-100">
              free on Google Play
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-2.5 py-0.5 text-[10px] sm:text-[11px] whitespace-nowrap transition-colors"
          >
            <span>Get App</span>
            <ArrowRight className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss app banner"
            className="p-0.5 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
