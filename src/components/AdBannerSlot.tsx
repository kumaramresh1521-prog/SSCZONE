"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Sparkles,
  Target,
  Send,
  Keyboard,
  Trophy,
  BookOpen,
  Flame,
  Info,
} from "lucide-react";
import { SiteAdsConfig, AdSlotConfig, AdSenseFormat } from "@/lib/ads-types";

interface AdBannerSlotProps {
  slotKey: string;
  className?: string;
  /**
   * Optional inline fallback or override when slot is disabled
   */
  fallback?: React.ReactNode;
  /**
   * Admin preview mode only: renders a visible placeholder for AdSense slots
   * even before Google approves or fills them. Live visitor pages ALWAYS collapse
   * to 0px until AdSense actually fills the unit.
   */
  previewMode?: boolean;
}

// Global cached config to prevent re-fetching across multiple slots on the same page
let memoryCachedConfig: SiteAdsConfig | null = null;
let isFetchingPromise: Promise<SiteAdsConfig | null> | null = null;

async function fetchAdsConfig(forceRefresh = false): Promise<SiteAdsConfig | null> {
  if (!forceRefresh && memoryCachedConfig) return memoryCachedConfig;
  if (!forceRefresh && isFetchingPromise) return isFetchingPromise;

  isFetchingPromise = fetch("/api/ads", { cache: "no-store" })
    .then((res) => res.json())
    .then((data) => {
      if (data.success && data.config) {
        memoryCachedConfig = data.config;
        return data.config;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      isFetchingPromise = null;
    });

  return isFetchingPromise;
}

function normalizePublisherId(raw?: string | null): string {
  if (!raw) return "";
  const matched = raw.match(/ca-pub-\d{10,}/i) || raw.match(/pub-\d{10,}/i);
  if (!matched) return "";
  const id = matched[0].toLowerCase();
  return id.startsWith("ca-pub-") ? id : `ca-${id}`;
}

function getFormatLabel(format: AdSenseFormat): string {
  switch (format) {
    case "in-article":
      return "In-Article Fluid";
    case "in-feed":
      return "In-Feed Fluid";
    case "multiplex":
      return "Multiplex (autorelaxed)";
    default:
      return "Display Responsive";
  }
}

export default function AdBannerSlot({
  slotKey,
  className = "",
  fallback = null,
  previewMode = false,
}: AdBannerSlotProps) {
  const [config, setConfig] = useState<SiteAdsConfig | null>(memoryCachedConfig);
  const [loaded, setLoaded] = useState(!!memoryCachedConfig);
  const [adStatus, setAdStatus] = useState<"pending" | "filled" | "unfilled">("pending");
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string | null>(null);

  let activeSlot: AdSlotConfig | undefined = config?.slots?.[slotKey];
  if (!activeSlot && slotKey === "qb_solution") {
    activeSlot = config?.slots?.inDrillSolution;
  }

  const resolvedPubId = normalizePublisherId(
    config?.publisherId || process.env.NEXT_PUBLIC_ADSENSE_ID || ""
  );
  const adsenseSlotId = activeSlot?.type === "adsense" ? activeSlot.adsenseSlotId?.trim() : undefined;
  const adsenseFormat: AdSenseFormat = activeSlot?.adsenseFormat || "display";
  const canRenderAdSense = Boolean(
    !previewMode &&
      loaded &&
      config?.enabledGlobally &&
      activeSlot?.enabled &&
      activeSlot?.type === "adsense" &&
      resolvedPubId &&
      adsenseSlotId
  );

  // Load config once per session and refresh if Admin saves changes
  useEffect(() => {
    let isMounted = true;
    const syncConfig = (force = false) => {
      fetchAdsConfig(force).then((cfg) => {
        if (isMounted) {
          if (cfg) setConfig(cfg);
          setLoaded(true);
        }
      });
    };

    if (!memoryCachedConfig) {
      syncConfig(false);
    } else {
      setConfig(memoryCachedConfig);
      setLoaded(true);
    }

    const onAdsChanged = () => {
      memoryCachedConfig = null;
      syncConfig(true);
    };
    window.addEventListener("ssczone-ads-changed", onAdsChanged);
    return () => {
      isMounted = false;
      window.removeEventListener("ssczone-ads-changed", onAdsChanged);
    };
  }, []);

  // Push AdSense request once per unit + collapse to 0px unless data-ad-status="filled"
  useEffect(() => {
    if (!canRenderAdSense || !insRef.current || typeof window === "undefined") return;

    const ins = insRef.current;
    const unitKey = `${resolvedPubId}:${adsenseSlotId}:${adsenseFormat}`;
    setAdStatus("pending");

    const evaluateStatus = () => {
      const statusAttr = ins.getAttribute("data-ad-status");
      if (statusAttr === "filled") {
        setAdStatus("filled");
        return true;
      }
      if (statusAttr === "unfilled") {
        setAdStatus("unfilled");
        return true;
      }
      const iframe = ins.querySelector("iframe");
      if (iframe && iframe.getBoundingClientRect().height > 10) {
        setAdStatus("filled");
        return true;
      }
      return false;
    };

    // Observe Google's data-ad-status attribute just like the Android collapsible AdBanner
    const observer = new MutationObserver(() => {
      evaluateStatus();
    });
    observer.observe(ins, {
      attributes: true,
      attributeFilter: ["data-ad-status", "data-adsbygoogle-status", "style"],
      childList: true,
      subtree: true,
    });

    if (pushedKeyRef.current !== unitKey && !ins.getAttribute("data-adsbygoogle-status")) {
      pushedKeyRef.current = unitKey;
      try {
        const w = window as unknown as { adsbygoogle?: unknown[] };
        (w.adsbygoogle = w.adsbygoogle || []).push({});
      } catch {
        setAdStatus("unfilled");
      }
    } else {
      evaluateStatus();
    }

    // Safety timer: keep collapsed if blocked, offline, or still pending approval
    const timer = window.setTimeout(() => {
      if (!evaluateStatus()) {
        setAdStatus("unfilled");
      }
    }, 5000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [canRenderAdSense, resolvedPubId, adsenseSlotId, adsenseFormat]);

  if (!loaded || !config) return null;
  if (!config.enabledGlobally && !previewMode) return null;

  const slot = activeSlot;
  if (!slot || (!slot.enabled && !previewMode)) {
    return <>{fallback}</>;
  }

  // ── 1. PROMO CARD (Interactive Modern Preset Card) ──
  if (slot.type === "promo_card" && slot.promoCard) {
    const card = slot.promoCard;
    const theme = card.theme || "indigo";

    const themeStyles = {
      indigo: {
        wrapper: "border-indigo-200/90 bg-gradient-to-r from-indigo-50/80 via-blue-50/50 to-indigo-100/70 hover:border-indigo-300",
        badge: "bg-indigo-600/10 text-indigo-700 border-indigo-300/60",
        iconBox: "bg-indigo-600 text-white shadow-indigo-200",
        btn: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200",
        subtext: "text-indigo-950/70",
      },
      emerald: {
        wrapper: "border-emerald-200/90 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-green-100/70 hover:border-emerald-300",
        badge: "bg-emerald-600/10 text-emerald-800 border-emerald-300/60",
        iconBox: "bg-emerald-600 text-white shadow-emerald-200",
        btn: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200",
        subtext: "text-emerald-950/70",
      },
      amber: {
        wrapper: "border-amber-200/90 bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-yellow-100/70 hover:border-amber-300",
        badge: "bg-amber-600/15 text-amber-900 border-amber-300/60",
        iconBox: "bg-amber-500 text-slate-950 shadow-amber-200",
        btn: "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 shadow-amber-200 font-black",
        subtext: "text-amber-950/70",
      },
      blue: {
        wrapper: "border-sky-200/90 bg-gradient-to-r from-sky-50/80 via-blue-50/50 to-cyan-100/70 hover:border-sky-300",
        badge: "bg-sky-600/10 text-sky-800 border-sky-300/60",
        iconBox: "bg-sky-500 text-white shadow-sky-200",
        btn: "bg-sky-600 hover:bg-sky-700 text-white shadow-sky-200",
        subtext: "text-sky-950/70",
      },
      rose: {
        wrapper: "border-rose-200/90 bg-gradient-to-r from-rose-50/80 via-pink-50/50 to-red-100/70 hover:border-rose-300",
        badge: "bg-rose-600/10 text-rose-800 border-rose-300/60",
        iconBox: "bg-rose-600 text-white shadow-rose-200",
        btn: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-200",
        subtext: "text-rose-950/70",
      },
      dark: {
        wrapper: "border-slate-800 bg-gradient-to-r from-slate-900 via-gray-900 to-slate-950 text-white hover:border-slate-700",
        badge: "bg-amber-400/20 text-amber-300 border-amber-400/40",
        iconBox: "bg-amber-500 text-slate-950 shadow-black",
        btn: "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-black font-black",
        subtext: "text-slate-300",
      },
    }[theme];

    function renderIcon() {
      switch (card.icon) {
        case "target":
          return <Target className="h-4 w-4 sm:h-5 sm:w-5" />;
        case "telegram":
          return <Send className="h-4 w-4 sm:h-5 sm:w-5" />;
        case "keyboard":
          return <Keyboard className="h-4 w-4 sm:h-5 sm:w-5" />;
        case "trophy":
          return <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />;
        case "book":
          return <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />;
        case "flame":
          return <Flame className="h-4 w-4 sm:h-5 sm:w-5" />;
        default:
          return <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />;
      }
    }

    const isInternal = card.targetUrl.startsWith("/") || card.targetUrl.startsWith("#");

    const ActionButton = (
      <span className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 w-auto rounded-lg sm:rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-bold shadow-xs active:scale-98 transition-all shrink-0 cursor-pointer whitespace-nowrap ${themeStyles.btn}`}>
        <span>{card.ctaText || "Check It Out ➔"}</span>
        {!isInternal && <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />}
      </span>
    );

    return (
      <div
        className={`w-full overflow-hidden rounded-xl sm:rounded-2xl border p-2.5 sm:p-4 shadow-2xs transition-all hover:shadow-md ${themeStyles.wrapper} ${className}`}
      >
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className={`flex h-8 w-8 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg sm:rounded-xl shadow-xs font-black ${themeStyles.iconBox}`}>
              {renderIcon()}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-0.5 sm:mb-1">
                {card.badge && (
                  <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.2 sm:px-2 sm:py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider border ${themeStyles.badge}`}>
                    <span>{card.badge}</span>
                  </span>
                )}
                <span className="hidden sm:inline-block text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                  Featured
                </span>
              </div>

              <h4 className="text-[11px] sm:text-sm font-black text-slate-900 leading-snug line-clamp-1">
                {card.title}
              </h4>

              {card.subtitle && (
                <p className={`hidden sm:block text-[11px] sm:text-xs leading-snug line-clamp-1 mt-0.5 font-medium ${themeStyles.subtext}`}>
                  {card.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {isInternal ? (
              <Link href={card.targetUrl} className="block w-auto">
                {ActionButton}
              </Link>
            ) : (
              <a
                href={card.targetUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="block w-auto"
              >
                {ActionButton}
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 2. AFFILIATE BANNER (Books, Courses, Equipment) ──
  if (slot.type === "affiliate" && slot.affiliateBanner) {
    const banner = slot.affiliateBanner;
    return (
      <div
        className={`w-full overflow-hidden rounded-xl sm:rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/80 via-orange-50/40 to-amber-100/70 p-2.5 sm:p-4 shadow-2xs transition-all hover:border-amber-300 hover:shadow-md ${className}`}
      >
        <div className="flex items-center justify-between gap-2.5 sm:gap-3.5">
          <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0">
            {banner.imageUrl && (
              <div className="relative h-9 w-9 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-lg sm:rounded-xl border border-amber-200 bg-white shadow-2xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-0.5 sm:mb-1">
                {banner.badge && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.2 sm:px-2 sm:py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-900 border border-amber-300/60">
                    <Sparkles className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-amber-600" />
                    <span>{banner.badge}</span>
                  </span>
                )}
                <span className="hidden sm:inline-block text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                  Sponsored Partner
                </span>
              </div>

              <h4 className="text-[11px] sm:text-sm font-black text-slate-900 leading-tight truncate">
                {banner.title}
              </h4>

              {banner.subtitle && (
                <p className="hidden sm:block text-[11px] sm:text-xs text-slate-600 leading-snug line-clamp-1 mt-0.5 font-medium">
                  {banner.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <a
              href={banner.targetUrl}
              target="_blank"
              rel={banner.relSponsored !== false ? "noopener noreferrer sponsored" : "noopener noreferrer"}
              className="flex items-center justify-center gap-1 sm:gap-1.5 w-auto rounded-lg sm:rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-black text-slate-950 shadow-xs hover:from-amber-600 hover:to-orange-600 active:scale-98 transition-all whitespace-nowrap"
            >
              <span>{banner.ctaText || "Check Offer ➔"}</span>
              <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. GOOGLE ADSENSE UNIT (Policy-safe collapsible — 0px until filled!) ──
  if (slot.type === "adsense") {
    // Admin preview card so admins can verify unit config before approval
    if (previewMode) {
      return (
        <div className={`w-full overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-center ${className}`}>
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
            <span>Advertisement Preview</span>
            <span className="flex items-center gap-1 text-slate-400">
              <span>AdChoices</span>
              <Info className="h-2.5 w-2.5 text-blue-500" />
            </span>
          </div>
          <div className="min-h-[84px] flex flex-col items-center justify-center bg-white rounded-xl border border-dashed border-slate-300 p-3 text-slate-500">
            <p className="text-xs font-bold text-slate-800">
              Google AdSense — {getFormatLabel(adsenseFormat)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Publisher: <code className="font-mono text-slate-700">{resolvedPubId || "Not set"}</code> • Slot ID:{" "}
              <code className="font-mono text-blue-700">{adsenseSlotId || "Missing"}</code>
            </p>
            <p className="text-[10px] text-emerald-700 font-semibold mt-1">
              Live site stays 0px collapsed until AdSense approves &amp; fills this unit.
            </p>
          </div>
        </div>
      );
    }

    if (!resolvedPubId || !adsenseSlotId) {
      return null;
    }

    const isFilled = adStatus === "filled";
    const insProps: Record<string, string> = {};
    let insStyle: React.CSSProperties = { display: "block" };

    if (adsenseFormat === "in-article") {
      insStyle = { display: "block", textAlign: "center" };
      insProps["data-ad-layout"] = "in-article";
      insProps["data-ad-format"] = "fluid";
    } else if (adsenseFormat === "in-feed") {
      insProps["data-ad-format"] = "fluid";
      if (slot.adsenseLayoutKey) {
        insProps["data-ad-layout-key"] = slot.adsenseLayoutKey;
      }
    } else if (adsenseFormat === "multiplex") {
      insProps["data-ad-format"] = "autorelaxed";
    } else {
      insProps["data-ad-format"] = "auto";
      insProps["data-full-width-responsive"] = "true";
    }

    // Keep full horizontal width (so AdSense can measure & fill) while collapsing
    // vertical height to 0px until data-ad-status="filled" — matching Android AdBanner.tsx.
    return (
      <div
        aria-hidden={!isFilled}
        className={
          isFilled
            ? `w-full overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200/90 bg-slate-50/80 p-2 sm:p-3 text-center transition-opacity duration-200 opacity-100 ${className}`
            : "w-full overflow-hidden h-0 max-h-0 m-0 p-0 border-0 opacity-0 pointer-events-none"
        }
      >
        {isFilled && (
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
            <span>Advertisement</span>
            <span className="flex items-center gap-1 text-slate-400">
              <span>AdChoices</span>
              <Info className="h-2.5 w-2.5 text-blue-500" />
            </span>
          </div>
        )}
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={insStyle}
          data-ad-client={resolvedPubId}
          data-ad-slot={adsenseSlotId}
          {...insProps}
        />
      </div>
    );
  }

  // ── 4. CUSTOM HTML / SCRIPT EMBED ──
  if (slot.type === "html" && slot.customHtml) {
    return (
      <div
        className={`w-full overflow-hidden rounded-2xl ${className}`}
        dangerouslySetInnerHTML={{ __html: slot.customHtml }}
      />
    );
  }

  return null;
}
