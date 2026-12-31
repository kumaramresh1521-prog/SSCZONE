"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Smartphone,
  Bell,
  Sliders,
  RefreshCw,
  Save,
  Plus,
  Trash2,
  ShieldAlert,
  Layout,
  ArrowUp,
  ArrowDown,
  BookOpen,
  BarChart3,
  DollarSign,
  Clock,
  ExternalLink,
  Flag,
  Users,
  CheckCircle2,
  Package,
  Bookmark,
  Globe,
  Zap,
  Target,
  FileText,
  Share2,
  LayoutGrid,
} from "lucide-react";
import toast from "react-hot-toast";
import QuickGridEditor from "@/components/QuickGridEditor";
import StudyModulesEditor from "@/components/StudyModulesEditor";
import AppExtraControlsEditor from "@/components/AppExtraControlsEditor";
import {
  MobileAppConfig,
  DEFAULT_MOBILE_APP_CONFIG,
  mergeMobileAppConfig,
  AdminNotificationItem,
  RemoteSyllabusAddedChapter,
  CustomStudyModuleItem,
  CustomStudyModuleColor,
  CustomStudyModuleIcon,
  CustomStudyModuleActionType,
  CustomStudyModulePlacement,
  ExamTimerMode,
  ExamTimerRule,
  ExamMarkingRule,
  FocusTimerPresetItem,
} from "@/lib/mobile-app-config";

type AdminTab =
  | "announcement"
  | "banners"
  | "features"
  | "syllabus"
  | "monetization"
  | "telemetry"
  | "version";

interface TelemetryData {
  checkedAt?: string;
  counts?: {
    users: number;
    exams: number;
    totalExams: number;
    papers: number;
    questions: number;
    bookmarks: number;
    syllabusRows: number;
    testAttempts: number;
    reports: number;
    activeSubscriptions: number;
    packages: number;
  };
  exams?: Array<{
    id: number;
    title: string;
    slug: string;
    is_active?: boolean;
    papers_count?: number;
  }>;
  recentReports?: Array<{
    id: number | string;
    question_id: number;
    reason: string;
    status: string;
    created_at: string;
  }>;
  packages?: Array<{
    id: number;
    title: string;
    exam_id: number | null;
    price: number;
    duration_days: number;
  }>;
  adsSummary?: {
    enabledGlobally: boolean;
    inlineInterval: number;
    slots: Array<{
      id: string;
      name: string;
      category: string;
      type: string;
      enabled: boolean;
      title: string;
    }>;
  };
  pingSummary?: {
    totalPings: number;
    byVersion: Record<string, number>;
    byExam: Record<string, number>;
    lastPingAt: string | null;
    todayPings?: number;
    todayApproxDevices?: number;
    last7dPings?: number;
    last7dApproxDevices?: number;
    last30dPings?: number;
    onlineNow15m?: number;
    onlineNow60m?: number;
    dailyTrend?: Array<{ date: string; pings: number; approxUnique: number }>;
  };
  registeredDevices?: {
    total: number;
    playCount: number;
    websiteCount: number;
    permGranted: number;
    last24h: number;
    last7d: number;
    last30d?: number;
    newToday?: number;
    newLast7d?: number;
    trackedFirstSeenCount?: number;
    latestAt: string | null;
    byVersion: Record<string, number>;
    byExam: Record<string, number>;
    cleanupStats?: {
      lastCheckedAt: string | null;
      checkedTotal: number;
      activeInstalled: number;
      uninstalledRemoved: number;
      cumulativeUninstalled: number;
      unknownSkipped: number;
    };
  };
  webPush?: {
    configured: boolean;
    totalSubscribers: number;
    mobileCount: number;
    desktopCount: number;
    last24h: number;
  };
  webLive?: {
    onlineNow15m: number;
    onlineNow60m: number;
    loggedInNow15m: number;
    todayPings: number;
    todayApproxVisitors: number;
    totalPings: number;
    lastPingAt: string | null;
    topPages: Array<{ path: string; hits: number }>;
  };
  combinedLive15m?: number;
  liveAlerts?: {
    threshold: number;
    lastAlertAt: string | null;
    unreadCount: number;
    recent: Array<{
      id: string;
      totalLive15m: number;
      appLive15m: number;
      webLive15m: number;
      message: string;
      triggeredAt: string;
      read: boolean;
      appPushSent: number;
      webPushSent: number;
    }>;
  };
}

export default function MobileAppAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("announcement");
  const [config, setConfig] = useState<MobileAppConfig | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);
  const [clearingTelemetry, setClearingTelemetry] = useState(false);
  const [showAllPingVersions, setShowAllPingVersions] = useState(false);
  const [cleaningDevices, setCleaningDevices] = useState(false);

  // Admin-only Clear Breakdown: Installed App Devices (Logged-in vs Guest) & Total Accounts
  const [installedReport, setInstalledReport] = useState<{
    checkedAt: string;
    summary: {
      totalInstalled: number;
      loggedInDevices: number;
      uniqueLoggedInUsers: number;
      guestDevices: number;
      playCount: number;
      websiteCount: number;
      notifOnCount: number;
      totalSignedUpAccounts: number;
      webOrInactiveAccounts: number;
      approxCombinedUsers: number;
      uninstalledRemoved: number;
      lastCleanupAt: string | null;
    };
    devices: Array<{
      id: string;
      isGuest: boolean;
      userLabel: string;
      email: string | null;
      appVersion: string;
      flavor: string;
      examSlug: string;
      permissionGranted: boolean;
      firstSeenAt: string | null;
      updatedAt: string | null;
    }>;
  } | null>(null);
  const [loadingInstalled, setLoadingInstalled] = useState(false);

  // Live Firebase Analytics (GA4 Data API) State
  const [ga4, setGa4] = useState<{
    fetchedAt: string;
    propertyId: string;
    realtime30m: number;
    today: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number };
    last7d: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number };
    last30d: { activeUsers: number; newUsers: number; sessions: number; screenViews: number; engagementSec: number; eventCount: number };
    dailyTrend: Array<{ date: string; activeUsers: number; newUsers: number; sessions: number }>;
    byVersion: Array<{ version: string; activeUsers: number; newUsers: number }>;
    byCity: Array<{ city: string; region: string; activeUsers: number }>;
    byScreen: Array<{ screen: string; views: number; activeUsers: number; engagementSec: number }>;
    byEvent: Array<{ event: string; count: number; activeUsers: number }>;
    byDevice: Array<{ model: string; activeUsers: number }>;
  } | null>(null);
  const [loadingGa4, setLoadingGa4] = useState(false);
  const [ga4Error, setGa4Error] = useState<string | null>(null);

  // Syllabus Editor Draft State (D)
  const [selectedSylExam, setSelectedSylExam] = useState("ssc-cgl");
  const [newChapSubj, setNewChapSubj] =
    useState<RemoteSyllabusAddedChapter["subjectId"]>("quant");
  const [newChapCat, setNewChapCat] = useState("Arithmetic");
  const [newChapName, setNewChapName] = useState("");
  const [newChapHindi, setNewChapHindi] = useState("");
  const [newChapExpQ, setNewChapExpQ] = useState("2-3 Qs");
  const [newChapHighWt, setNewChapHighWt] = useState(true);
  const [newPolicyExamSlug, setNewPolicyExamSlug] = useState("");
  const [newMarkingSlug, setNewMarkingSlug] = useState("");

  // Push Notification Broadcast State (FCM)
  const [pushStatus, setPushStatus] = useState<{
    configured: boolean;
    projectId: string;
    registeredDevicesCount: number;
    byExam: Record<string, number>;
    byFlavor: Record<string, number>;
    history: Array<{
      id: string;
      title: string;
      body: string;
      topic: string;
      sentAt: string;
    }>;
  } | null>(null);
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushTopic, setPushTopic] = useState("all_users");
  const [pushActionType, setPushActionType] = useState("daily_quiz");
  const [pushActionTarget, setPushActionTarget] = useState("");
  const [pushAddToFeed, setPushAddToFeed] = useState(true);
  const [sendingPush, setSendingPush] = useState(false);

  // Web Browser Push Notification State (VAPID)
  const [webPushStatus, setWebPushStatus] = useState<{
    configured: boolean;
    totalSubscribers: number;
    mobileCount: number;
    desktopCount: number;
    last24h: number;
    history: Array<{
      id: string;
      title: string;
      body: string;
      url: string;
      sentCount: number;
      failedCount: number;
      removedExpired: number;
      sentAt: string;
    }>;
  } | null>(null);
  const [webPushTitle, setWebPushTitle] = useState("");
  const [webPushBody, setWebPushBody] = useState("");
  const [webPushUrl, setWebPushUrl] = useState("/daily-quiz");
  const [webPushImage, setWebPushImage] = useState("");
  const [sendingWebPush, setSendingWebPush] = useState(false);

  // App User Suggestions State
  const [suggestions, setSuggestions] = useState<
    Array<{
      id: string;
      email: string;
      category: "feature" | "bug" | "content" | "other";
      description: string;
      appVersion: string;
      examSlug: string;
      platform: string;
      status: "new" | "reviewed" | "resolved";
      createdAt: string;
    }>
  >([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    try {
      setLoadingSuggestions(true);
      const res = await fetch("/api/app-suggestions", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setSuggestions(Array.isArray(json?.items) ? json.items : []);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  const handleUpdateSuggestionStatus = async (
    id: string,
    status: "new" | "reviewed" | "resolved"
  ) => {
    try {
      const res = await fetch("/api/app-suggestions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        toast.error("Failed to update status");
        return;
      }
      setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      toast.success(`Marked as ${status}`);
    } catch {
      toast.error("Network error updating suggestion");
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    try {
      const res = await fetch("/api/app-suggestions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        toast.error("Failed to delete suggestion");
        return;
      }
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
      toast.success("Suggestion deleted");
    } catch {
      toast.error("Network error deleting suggestion");
    }
  };

  const fetchWebPushStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/web-push/send", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setWebPushStatus(json);
      }
    } catch {}
  }, []);

  const fetchPushStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/mobile-push/send", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setPushStatus(json);
      }
    } catch {}
  }, []);

  const fetchGa4 = useCallback(async (forceRefresh = false) => {
    try {
      setLoadingGa4(true);
      setGa4Error(null);
      const res = await fetch(
        forceRefresh ? "/api/firebase-analytics?refresh=1" : "/api/firebase-analytics",
        { cache: "no-store" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGa4Error(json?.error || "Could not load GA4 Analytics");
        return;
      }
      setGa4(json);
    } catch {
      setGa4Error("Network error loading Firebase Analytics");
    } finally {
      setLoadingGa4(false);
    }
  }, []);

  const fetchInstalledDevices = useCallback(async () => {
    try {
      setLoadingInstalled(true);
      const res = await fetch("/api/mobile-push/devices", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setInstalledReport(json);
      }
    } catch {
      // ignore non-fatal device list failure
    } finally {
      setLoadingInstalled(false);
    }
  }, []);

  const fetchTelemetry = useCallback(async () => {
    try {
      setLoadingTelemetry(true);
      const res = await fetch("/api/app-telemetry", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setTelemetry(json);
      }
    } catch {
      // ignore non-fatal telemetry failure
    } finally {
      setLoadingTelemetry(false);
    }
  }, []);

  const handleCleanupDevices = useCallback(async () => {
    try {
      setCleaningDevices(true);
      const res = await fetch("/api/mobile-push/cleanup", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error || "Failed to verify installed devices");
        return;
      }
      toast.success(
        `Checked ${json.checkedTotal}: ${json.activeInstalled} active, ${json.uninstalledRemoved} uninstalled removed!`
      );
      void fetchTelemetry();
      void fetchInstalledDevices();
    } catch {
      toast.error("Network error checking installed devices");
    } finally {
      setCleaningDevices(false);
    }
  }, [fetchTelemetry, fetchInstalledDevices]);

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/app-config?includeWeb=1", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setConfig(mergeMobileAppConfig(data));
        return;
      }
      setConfig(DEFAULT_MOBILE_APP_CONFIG);
    } catch {
      setConfig(DEFAULT_MOBILE_APP_CONFIG);
      toast.error("Using default app configuration");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchConfig();
    void fetchTelemetry();
    void fetchInstalledDevices();
    void fetchGa4();
    void fetchPushStatus();
    void fetchWebPushStatus();
    void fetchSuggestions();
  }, [fetchConfig, fetchTelemetry, fetchInstalledDevices, fetchGa4, fetchPushStatus, fetchWebPushStatus, fetchSuggestions]);

  const handleSendPush = async () => {
    if (!pushTitle.trim() || !pushBody.trim()) {
      toast.error("Push title and message are required");
      return;
    }
    try {
      setSendingPush(true);
      const res = await fetch("/api/mobile-push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pushTitle.trim(),
          body: pushBody.trim(),
          topic: pushTopic,
          actionType: pushActionType,
          actionTarget: pushActionTarget.trim(),
          alsoAddToFeed: pushAddToFeed,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Failed to send push notification");
        return;
      }
      toast.success(`Push sent to ${json.topic || pushTopic}!`);
      setPushTitle("");
      setPushBody("");
      if (pushAddToFeed) void fetchConfig();
      void fetchPushStatus();
    } catch {
      toast.error("Network error sending push notification");
    } finally {
      setSendingPush(false);
    }
  };

  const handleSendWebPush = async () => {
    if (!webPushTitle.trim() || !webPushBody.trim()) {
      toast.error("Web notification title and message are required");
      return;
    }
    try {
      setSendingWebPush(true);
      const res = await fetch("/api/web-push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: webPushTitle.trim(),
          body: webPushBody.trim(),
          url: webPushUrl.trim() || "/",
          image: webPushImage.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Failed to send web push notification");
        return;
      }
      toast.success(
        `Web push sent to ${json.result?.sentCount ?? 0} browser(s)!`
      );
      setWebPushTitle("");
      setWebPushBody("");
      setWebPushImage("");
      void fetchWebPushStatus();
      void fetchTelemetry();
    } catch {
      toast.error("Network error sending web push notification");
    } finally {
      setSendingWebPush(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    try {
      setSaving(true);
      const res = await fetch("/api/app-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.config) setConfig(mergeMobileAppConfig(data.config));
        toast.success("Mobile App settings updated live!");
      } else {
        toast.error(data.error || "Failed to save");
      }
    } catch {
      toast.error("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-semibold text-slate-500">Loading Mobile App Gateway...</p>
        </div>
      </div>
    );
  }

  const activeSylOverride = config.syllabusSync.overrides[selectedSylExam] || {
    hiddenChapterIds: [],
    highWeightageIds: [],
    addedChapters: [],
  };

  const updateSylOverride = (
    patch: Partial<{
      hiddenChapterIds: string[];
      highWeightageIds: string[];
      addedChapters: RemoteSyllabusAddedChapter[];
    }>
  ) => {
    setConfig({
      ...config,
      syllabusSync: {
        ...config.syllabusSync,
        overrides: {
          ...config.syllabusSync.overrides,
          [selectedSylExam]: {
            ...activeSylOverride,
            ...patch,
          },
        },
      },
    });
  };

  const moveHomeSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= config.homeLayout.sections.length) return;
    const copy = [...config.homeLayout.sections];
    const [picked] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, picked);
    setConfig({
      ...config,
      homeLayout: { ...config.homeLayout, sections: copy },
    });
  };

  const examOptions = [
    { slug: "ssc-cgl", label: "SSC CGL" },
    { slug: "ssc-chsl", label: "SSC CHSL" },
    { slug: "ssc-cpo", label: "SSC CPO" },
    { slug: "ssc-mts", label: "SSC MTS" },
    { slug: "ssc-gd", label: "SSC GD" },
  ];

  const daysRemaining = (() => {
    if (!config.countdown.targetDate) return null;
    const target = new Date(`${config.countdown.targetDate}T00:00:00`);
    if (isNaN(target.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - today.getTime()) / 86400000);
  })();

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-6 text-white shadow-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
                <Smartphone className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                ● Live Mobile Gateway
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                New Modules Default: OFF (Zero UI Impact)
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              SSCZone Mobile App Command Center
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              Remotely control countdowns, notifications, home layout, tool switches, syllabus sync,
              telemetry, ads &amp; packages without rebuilding the APK.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-blue-500 active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save All Changes"}
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
          {[
            { id: "announcement", label: "🚨 Popup & Alerts (B)", icon: Bell },
            { id: "banners", label: "🖼️ Home Layout & Banners (C)", icon: Layout },
            { id: "features", label: "🎛️ Switches & Maintenance (C)", icon: Sliders },
            { id: "syllabus", label: "📚 Remote Syllabus (D)", icon: BookOpen },
            { id: "monetization", label: "💰 Ads & Packages (G)", icon: DollarSign },
            { id: "telemetry", label: "📊 Telemetry & Usage (F)", icon: BarChart3 },
            { id: "version", label: "🔄 Version & Update", icon: RefreshCw },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  active
                    ? "bg-white text-slate-900 shadow-md"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Form (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* TAB 1: POPUP, COUNTDOWN & NOTIFICATIONS FEED (B) */}
          {activeTab === "announcement" && (
            <div className="space-y-6">
              {/* Broadcast Popup */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      In-App Broadcast Popup
                    </h2>
                    <p className="text-xs text-slate-500">
                      Shown to students when they launch the mobile app.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.announcement.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcement: { ...config.announcement, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    <span className="ml-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                      {config.announcement.enabled ? "ACTIVE" : "OFF"}
                    </span>
                  </label>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Popup Badge / Tag
                    </label>
                    <input
                      type="text"
                      value={config.announcement.badge}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcement: { ...config.announcement, badge: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Headline Title
                    </label>
                    <input
                      type="text"
                      value={config.announcement.title}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcement: { ...config.announcement, title: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Message Body
                    </label>
                    <textarea
                      rows={2}
                      value={config.announcement.message}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcement: { ...config.announcement, message: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Banner Image URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={config.announcement.imageUrl || ""}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          announcement: { ...config.announcement, imageUrl: e.target.value },
                        })
                      }
                      placeholder="https://..."
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={config.announcement.buttonText}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            announcement: {
                              ...config.announcement,
                              buttonText: e.target.value,
                            },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Button Action
                      </label>
                      <select
                        value={config.announcement.actionType}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            announcement: {
                              ...config.announcement,
                              actionType: e.target.value,
                            },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="daily_quiz">Open Daily Free Quiz</option>
                        <option value="papers">Open Previous Papers</option>
                        <option value="syllabus">Open Syllabus Tracker</option>
                        <option value="notes">Open Chapter Notes</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* [B1] Exam Countdown Widget */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-indigo-600" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Exam Countdown Widget (B)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.countdown.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.countdown.enabled ? "LIVE ON HOME" : "OFF (UI UNCHANGED)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Shows days remaining to exam on Home screen only when turned ON.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.countdown.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          countdown: { ...config.countdown, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Countdown Title
                    </label>
                    <input
                      type="text"
                      value={config.countdown.title}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          countdown: { ...config.countdown, title: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Target Exam Date (YYYY-MM-DD)
                    </label>
                    <input
                      type="date"
                      value={config.countdown.targetDate}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          countdown: { ...config.countdown, targetDate: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Target Exam Scope
                    </label>
                    <select
                      value={config.countdown.examSlug}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          countdown: { ...config.countdown, examSlug: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="all">All Exams</option>
                      {examOptions.map((ex) => (
                        <option key={ex.slug} value={ex.slug}>
                          {ex.label} Only
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Tap Action
                    </label>
                    <select
                      value={config.countdown.actionType}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          countdown: { ...config.countdown, actionType: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="papers">Open PYQ Papers</option>
                      <option value="syllabus">Open Syllabus Tracker</option>
                      <option value="daily_quiz">Open Daily Quiz</option>
                      <option value="notes">Open Study Notes</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* [B2] Updates & Activity Center Control */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Updates &amp; Activity Screen Control (B)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.notificationsFeed.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.notificationsFeed.enabled ? "ACTIVE" : "OFF (DEFAULT FEED)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Control the Bell icon &quot;Updates &amp; Activity&quot; screen headers, built-in sections, and custom alerts.
                    </p>
                  </div>

                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.notificationsFeed.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          notificationsFeed: {
                            ...config.notificationsFeed,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                {/* Screen Titles & Section Controls */}
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Screen Header Title
                      </label>
                      <input
                        type="text"
                        value={config.notificationsFeed.screenTitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              screenTitle: e.target.value,
                            },
                          })
                        }
                        placeholder="Updates & Activity"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Header Subtitle (Empty = Auto Exam Name)
                      </label>
                      <input
                        type="text"
                        value={config.notificationsFeed.screenSubtitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              screenSubtitle: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. Exam Alerts & Live Feed"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Top Section Heading
                      </label>
                      <input
                        type="text"
                        value={config.notificationsFeed.todayHeading}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              todayHeading: e.target.value,
                            },
                          })
                        }
                        placeholder="Live Today"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Second Section Heading
                      </label>
                      <input
                        type="text"
                        value={config.notificationsFeed.earlierHeading}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              earlierHeading: e.target.value,
                            },
                          })
                        }
                        placeholder="Latest Shift Papers"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Built-In Feed Switches */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {[
                      { key: "showBroadcastItem", label: "Show Broadcast Announcement Card" },
                      { key: "showDailyQuizItem", label: "Show Daily Free Quiz Card" },
                      { key: "showStreakItem", label: "Show Study Streak Activity Card" },
                      { key: "showLatestPapers", label: "Show Latest Shift Papers List" },
                    ].map((opt) => (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-800 dark:text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean((config.notificationsFeed as any)[opt.key])}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              notificationsFeed: {
                                ...config.notificationsFeed,
                                [opt.key]: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 accent-blue-600"
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>

                  {config.notificationsFeed.showLatestPapers && (
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Latest Shift Papers Count (1–5)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={config.notificationsFeed.latestPapersLimit}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              latestPapersLimit: Math.max(1, Math.min(5, Number(e.target.value) || 3)),
                            },
                          })
                        }
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  )}

                  {/* Quick Add + Custom Items */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Custom Updates &amp; Alerts ({config.notificationsFeed.items.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        {
                          label: "+ Exam Alert",
                          icon: "📅",
                          title: "SSC Exam Schedule & Important Dates",
                          subtitle: "Check tier dates and start high-weightage revision.",
                          actionType: "syllabus" as const,
                        },
                        {
                          label: "+ New PYQ Paper",
                          icon: "📝",
                          title: "Latest Shift Paper Added!",
                          subtitle: "Attempt the newest full 100-question mock in CBT mode.",
                          actionType: "papers" as const,
                        },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          onClick={() => {
                            const newItem: AdminNotificationItem = {
                              id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                              icon: preset.icon,
                              title: preset.title,
                              subtitle: preset.subtitle,
                              group: "Today",
                              unread: true,
                              actionType: preset.actionType,
                              active: true,
                              createdAt: new Date().toISOString(),
                            };
                            setConfig({
                              ...config,
                              notificationsFeed: {
                                ...config.notificationsFeed,
                                items: [newItem, ...config.notificationsFeed.items],
                              },
                            });
                          }}
                          className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {preset.label}
                        </button>
                      ))}

                      <button
                        onClick={() => {
                          const newItem: AdminNotificationItem = {
                            id: `notif_${Date.now()}`,
                            icon: "🔔",
                            title: "New SSC CGL Update Released",
                            subtitle: "Check exam schedule & practice matching PYQs.",
                            badge: "NEW",
                            group: "Today",
                            unread: true,
                            actionType: "papers",
                            active: true,
                            createdAt: new Date().toISOString(),
                          };
                          setConfig({
                            ...config,
                            notificationsFeed: {
                              ...config.notificationsFeed,
                              items: [newItem, ...config.notificationsFeed.items],
                            },
                          });
                        }}
                        className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Custom
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {config.notificationsFeed.items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
                      No custom notification alerts added yet. Use quick buttons above to add one.
                    </p>
                  ) : (
                    config.notificationsFeed.items.map((item, idx) => (
                      <div
                        key={item.id}
                        className="space-y-2 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <input
                              type="text"
                              value={item.icon}
                              onChange={(e) => {
                                const list = [...config.notificationsFeed.items];
                                list[idx].icon = e.target.value;
                                setConfig({
                                  ...config,
                                  notificationsFeed: { ...config.notificationsFeed, items: list },
                                });
                              }}
                              className="w-10 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <select
                              value={item.group || "Today"}
                              onChange={(e) => {
                                const list = [...config.notificationsFeed.items];
                                list[idx].group = e.target.value as "Today" | "Earlier";
                                setConfig({
                                  ...config,
                                  notificationsFeed: { ...config.notificationsFeed, items: list },
                                });
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            >
                              <option value="Today">Top Section (Today)</option>
                              <option value="Earlier">Second Section (Earlier)</option>
                            </select>
                            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                              <input
                                type="checkbox"
                                checked={item.unread !== false}
                                onChange={(e) => {
                                  const list = [...config.notificationsFeed.items];
                                  list[idx].unread = e.target.checked;
                                  setConfig({
                                    ...config,
                                    notificationsFeed: { ...config.notificationsFeed, items: list },
                                  });
                                }}
                              />
                              Unread Dot
                            </label>
                            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                              <input
                                type="checkbox"
                                checked={item.active}
                                onChange={(e) => {
                                  const list = [...config.notificationsFeed.items];
                                  list[idx].active = e.target.checked;
                                  setConfig({
                                    ...config,
                                    notificationsFeed: { ...config.notificationsFeed, items: list },
                                  });
                                }}
                              />
                              Visible
                            </label>
                          </div>
                          <button
                            onClick={() => {
                              const list = config.notificationsFeed.items.filter(
                                (n) => n.id !== item.id
                              );
                              setConfig({
                                ...config,
                                notificationsFeed: { ...config.notificationsFeed, items: list },
                              });
                            }}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Alert title"
                            value={item.title}
                            onChange={(e) => {
                              const list = [...config.notificationsFeed.items];
                              list[idx].title = e.target.value;
                              setConfig({
                                ...config,
                                notificationsFeed: { ...config.notificationsFeed, items: list },
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <select
                            value={item.actionType}
                            onChange={(e) => {
                              const list = [...config.notificationsFeed.items];
                              list[idx].actionType = e.target.value as any;
                              setConfig({
                                ...config,
                                notificationsFeed: { ...config.notificationsFeed, items: list },
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="papers">Open Papers</option>
                            <option value="daily_quiz">Open Daily Quiz</option>
                            <option value="syllabus">Open Syllabus</option>
                            <option value="question_bank">Open Question Bank</option>
                            <option value="speed_test">Open Speed Test</option>
                            <option value="notes">Open Notes</option>
                            <option value="saved_vault">Open Saved Bookmarks</option>
                            <option value="progress">Open My Analytics</option>
                            <option value="url">Open External URL</option>
                          </select>
                        </div>

                        <input
                          type="text"
                          placeholder="Subtitle / detail message"
                          value={item.subtitle}
                          onChange={(e) => {
                            const list = [...config.notificationsFeed.items];
                            list[idx].subtitle = e.target.value;
                            setConfig({
                              ...config,
                              notificationsFeed: { ...config.notificationsFeed, items: list },
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />

                        {item.actionType === "url" && (
                          <input
                            type="text"
                            placeholder="https://ssc.gov.in/..."
                            value={item.actionUrl || ""}
                            onChange={(e) => {
                              const list = [...config.notificationsFeed.items];
                              list[idx].actionUrl = e.target.value;
                              setConfig({
                                ...config,
                                notificationsFeed: { ...config.notificationsFeed, items: list },
                              });
                            }}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Lock-Screen Firebase Push Notification Composer (#4) */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-sm dark:border-indigo-900/50 dark:bg-indigo-950/20">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 pb-4 dark:border-indigo-900/40">
                  <div>
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-indigo-600" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Lock-Screen Push Notification (Firebase FCM)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          pushStatus?.configured
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {pushStatus?.configured
                          ? "FCM READY"
                          : "NEEDS FIREBASE_SERVICE_ACCOUNT_JSON"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Send instant Android system notifications directly to students&apos; notification bar (Firebase project: <code className="font-bold">{pushStatus?.projectId || "ssczone-app-push"}</code> · Registered Devices: <strong>{pushStatus?.registeredDevicesCount ?? 0}</strong>).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchPushStatus()}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Notification Title (e.g. 🔥 SSC CHSL Shift 1 Live!)"
                      value={pushTitle}
                      onChange={(e) => setPushTitle(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={pushTopic}
                        onChange={(e) => setPushTopic(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="all_users">All App Users</option>
                        <option value="exam_ssc_cgl">Target: SSC CGL</option>
                        <option value="exam_ssc_chsl">Target: SSC CHSL</option>
                        <option value="exam_ssc_cpo">Target: SSC CPO</option>
                        <option value="exam_ssc_mts">Target: SSC MTS</option>
                        <option value="exam_ssc_gd">Target: SSC GD</option>
                        <option value="flavor_website">APK Users Only</option>
                        <option value="flavor_play">Play Store Users Only</option>
                      </select>
                      <select
                        value={pushActionType}
                        onChange={(e) => setPushActionType(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="daily_quiz">Open Daily Quiz</option>
                        <option value="papers">Open PYQ Papers</option>
                        <option value="question_bank">Open Question Bank</option>
                        <option value="focus_timer">Open Focus Timer</option>
                        <option value="syllabus">Open Syllabus</option>
                        <option value="notifications">Open Updates Feed</option>
                        <option value="url">Open Web URL</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Notification Message (e.g. Attempt today's 25-question bilingual speed quiz and check your rank!)"
                    value={pushBody}
                    onChange={(e) => setPushBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />

                  {pushActionType === "url" && (
                    <input
                      type="text"
                      placeholder="https://ssczone.com/..."
                      value={pushActionTarget}
                      onChange={(e) => setPushActionTarget(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={pushAddToFeed}
                        onChange={(e) => setPushAddToFeed(e.target.checked)}
                      />
                      Also save into In-App Updates Feed
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleSendPush()}
                      disabled={sendingPush}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {sendingPush ? "Sending Push..." : "Send Push Notification Now"}
                    </button>
                  </div>

                  {(pushStatus?.history?.length || 0) > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-indigo-100 pt-3 dark:border-indigo-900/40">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Recent Sent Pushes ({pushStatus!.history.length})
                      </p>
                      {pushStatus!.history.slice(0, 4).map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white">{h.title}</span>
                            <span className="ml-2 text-slate-500">{h.body}</span>
                          </div>
                          <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            {h.topic}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Web Browser Push Notifications (Outside-Browser Lockscreen / Desktop Tray) */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-4 dark:border-emerald-900/40">
                  <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                      <Globe className="h-5 w-5 text-emerald-600" />
                      Send Web Browser Push Notification
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Appears outside the browser in phone notification bar &amp; PC tray even when site is closed. Subscribers:{" "}
                      <strong>{webPushStatus?.totalSubscribers ?? 0}</strong> (Mobile:{" "}
                      {webPushStatus?.mobileCount ?? 0} · Desktop:{" "}
                      {webPushStatus?.desktopCount ?? 0}).
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      webPushStatus?.configured
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {webPushStatus?.configured ? "VAPID Ready" : "Add VAPID Keys"}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Web Notification Title (e.g. Daily Free SSC Quiz Live!)"
                      value={webPushTitle}
                      onChange={(e) => setWebPushTitle(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Click Target URL (e.g. /daily-quiz or /papers)"
                      value={webPushUrl}
                      onChange={(e) => setWebPushUrl(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Short alert message shown on phone lock-screen & desktop notification..."
                    value={webPushBody}
                    onChange={(e) => setWebPushBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Optional Banner Image URL (https://...)"
                      value={webPushImage}
                      onChange={(e) => setWebPushImage(e.target.value)}
                      className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSendWebPush()}
                      disabled={sendingWebPush}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      {sendingWebPush ? "Sending Web Push..." : "Send Web Notification"}
                    </button>
                  </div>

                  {(webPushStatus?.history?.length || 0) > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-emerald-100 pt-3 dark:border-emerald-900/40">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Recent Web Broadcasts ({webPushStatus!.history.length})
                      </p>
                      {webPushStatus!.history.slice(0, 4).map((wh) => (
                        <div
                          key={wh.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white">{wh.title}</span>
                            <span className="ml-2 text-slate-500">{wh.url}</span>
                          </div>
                          <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            Sent {wh.sentCount} · Fail {wh.failedCount}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOME LAYOUT, BANNERS & TICKER (C) */}
          {activeTab === "banners" && (
            <div className="space-y-6">
              {/* Ticker Control */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Announcement Ticker Text
                </h2>
                <p className="text-xs text-slate-500">
                  Live moving bar displayed inside Home header.
                </p>
                <input
                  type="text"
                  value={config.tickerText}
                  onChange={(e) => setConfig({ ...config, tickerText: e.target.value })}
                  className="mt-3 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* [C] Server-Driven Home Layout */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Server-Driven Home Layout (C)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.homeLayout.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.homeLayout.enabled ? "ACTIVE" : "OFF (DEFAULT LAYOUT)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Reorder Home sections, show carousel banners, or pin a Featured Paper ID.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.homeLayout.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          homeLayout: { ...config.homeLayout, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Display Home Carousel Banners on Mobile
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Requires Server-Driven Home Layout to be ON + at least 1 banner below.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.homeLayout.showHomeBanners}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          homeLayout: {
                            ...config.homeLayout,
                            showHomeBanners: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Featured Paper ID Override (0 = Latest Automatic)
                    </label>
                    <input
                      type="number"
                      value={config.homeLayout.featuredPaperId}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setConfig({
                          ...config,
                          featuredPaperId: val,
                          homeLayout: { ...config.homeLayout, featuredPaperId: val },
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Home Sections Order &amp; Visibility
                    </p>
                    {config.homeLayout.sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={sec.visible}
                            onChange={(e) => {
                              const copy = [...config.homeLayout.sections];
                              copy[idx] = { ...sec, visible: e.target.checked };
                              setConfig({
                                ...config,
                                homeLayout: { ...config.homeLayout, sections: copy },
                              });
                            }}
                            className="h-4 w-4 accent-blue-600"
                          />
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) => {
                              const copy = [...config.homeLayout.sections];
                              copy[idx] = { ...sec, title: e.target.value };
                              setConfig({
                                ...config,
                                homeLayout: { ...config.homeLayout, sections: copy },
                              });
                            }}
                            className="rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-slate-900 hover:border-slate-200 focus:border-blue-500 dark:text-white"
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => moveHomeSection(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => moveHomeSection(idx, 1)}
                            disabled={idx === config.homeLayout.sections.length - 1}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic Zero-APK Quick Grids (Top + NCERT below PYQ by Year) */}
              <QuickGridEditor
                heading="Top Homepage Quick Grid (Daily Quiz · CA · Vocab · Notes)"
                description="Compact pastel tiles at top of Home. Reorder, rename, change colors or add WebView tiles anytime — 0 APK rebuild!"
                grid={config.topQuickGrid}
                onChange={(next) => setConfig({ ...config, topQuickGrid: next })}
              />

              <QuickGridEditor
                heading="NCERT Corner Grid (Below PYQ by Year)"
                description="Shows NCERT Books, NCERT MCQs and any future NCERT tiles right below PYQ by Year."
                grid={config.ncertQuickGrid}
                onChange={(next) => setConfig({ ...config, ncertQuickGrid: next })}
              />

              {/* Paper Year Badge Control (Zero-APK toggle for Latest YYYY badge) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      PYQ Paper Year Badge Control
                    </h2>
                    <p className="text-xs text-slate-500">
                      Turn the &ldquo;Latest {'{year}'}&rdquo; pill ON/OFF anytime without rebuilding the app. When ON, it highlights only the highest available paper year automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        badgesControl: {
                          showLatestPaperYearBadge: !config.badgesControl?.showLatestPaperYearBadge,
                          latestPaperBadgeText:
                            config.badgesControl?.latestPaperBadgeText || "Latest {year}",
                        },
                      })
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      config.badgesControl?.showLatestPaperYearBadge
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {config.badgesControl?.showLatestPaperYearBadge ? "ON (LIVE)" : "OFF (HIDDEN)"}
                  </button>
                </div>
                <div className="mt-4 max-w-sm">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Badge Label (use <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{'{year}'}</code> placeholder)
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={config.badgesControl?.latestPaperBadgeText ?? "Latest {year}"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        badgesControl: {
                          showLatestPaperYearBadge: Boolean(
                            config.badgesControl?.showLatestPaperYearBadge
                          ),
                          latestPaperBadgeText: e.target.value,
                        },
                      })
                    }
                    placeholder="Latest {year}"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Built-in Study Modules Editor (Order, Text, Color, Visibility, Width) */}
              <StudyModulesEditor
                config={config.studyModulesControl}
                onChange={(next) => setConfig({ ...config, studyModulesControl: next })}
              />

              {/* Extra App Controls (Home Search/Ticker, Account Community Banner & Menu Rows) */}
              <AppExtraControlsEditor
                homeHeaderControl={config.homeHeaderControl}
                communityBanner={config.communityBanner}
                accountRowsControl={config.accountRowsControl}
                onChangeHomeHeader={(next) => setConfig({ ...config, homeHeaderControl: next })}
                onChangeCommunity={(next) => setConfig({ ...config, communityBanner: next })}
                onChangeAccountRows={(next) => setConfig({ ...config, accountRowsControl: next })}
              />

              {/* Custom Study Modules Builder (C) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Custom Study Modules Builder (C)
                      </h2>
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        Zero-Build Tabs
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Add extra Study Module tiles (In-app WebView tabs, Rapid Subject Quizzes,
                      Saved Vault, or Links) dynamically without rebuilding the APK.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        customStudyModules: {
                          ...config.customStudyModules,
                          enabled: !config.customStudyModules.enabled,
                        },
                      })
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      config.customStudyModules.enabled
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {config.customStudyModules.enabled
                      ? "LIVE ON MOBILE"
                      : "OFF (DEFAULT MODULES)"}
                  </button>
                </div>

                {!config.customStudyModules.enabled && (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                    Abhi <strong>Custom Study Modules OFF</strong> hain, isliye mobile app ke Study
                    Modules me koi extra tab nahi dikhega (default UI unchanged). Yahan presets ya
                    custom tiles design karke upar toggle ON karein jab live karna ho.
                  </div>
                )}

                {/* 1-Click Quick Presets */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {(
                    [
                      {
                        label: "+ Web / PDF Tab",
                        preset: {
                          title: "Current Affairs",
                          subtitle: "Monthly PDF & daily digest reader",
                          tag: "WEB TAB",
                          icon: "globe" as CustomStudyModuleIcon,
                          color: "teal" as CustomStudyModuleColor,
                          layout: "half" as const,
                          actionType: "note_web" as CustomStudyModuleActionType,
                          actionTarget: "https://ssczone.com/notes",
                        },
                      },
                      {
                        label: "+ Rapid GA Quiz (15Q)",
                        preset: {
                          title: "Rapid GA Practice",
                          subtitle: "15 quick high-yield PYQ MCQs",
                          tag: "15 MCQS",
                          icon: "zap" as CustomStudyModuleIcon,
                          color: "orange" as CustomStudyModuleColor,
                          layout: "half" as const,
                          actionType: "cbt_subject" as CustomStudyModuleActionType,
                          actionTarget: "General Awareness",
                        },
                      },
                      {
                        label: "+ Formula Notes",
                        preset: {
                          title: "Quant Formulas",
                          subtitle: "All-in-one arithmetic & advance sheet",
                          tag: "FORMULA",
                          icon: "file" as CustomStudyModuleIcon,
                          color: "blue" as CustomStudyModuleColor,
                          layout: "half" as const,
                          actionType: "notes" as CustomStudyModuleActionType,
                          actionTarget: "",
                        },
                      },
                      {
                        label: "+ Saved Vault",
                        preset: {
                          title: "Saved Vault",
                          subtitle: "Bookmarked MCQs & offline papers",
                          tag: "REVISION",
                          icon: "bookmark" as CustomStudyModuleIcon,
                          color: "purple" as CustomStudyModuleColor,
                          layout: "half" as const,
                          actionType: "saved_vault" as CustomStudyModuleActionType,
                          actionTarget: "",
                        },
                      },
                      {
                        label: "+ Wide External Banner",
                        preset: {
                          title: "Join Telegram Channel",
                          subtitle: "Daily PDFs, shift alerts & doubt solving",
                          tag: "COMMUNITY",
                          icon: "globe" as CustomStudyModuleIcon,
                          color: "pink" as CustomStudyModuleColor,
                          layout: "wide" as const,
                          actionType: "url" as CustomStudyModuleActionType,
                          actionTarget: "https://ssczone.com",
                        },
                      },
                      {
                        label: "+ Blank Module",
                        preset: {
                          title: "New Study Tab",
                          subtitle: "Tap to open resource",
                          tag: "NEW",
                          icon: "book" as CustomStudyModuleIcon,
                          color: "green" as CustomStudyModuleColor,
                          layout: "half" as const,
                          actionType: "notes" as CustomStudyModuleActionType,
                          actionTarget: "",
                        },
                      },
                    ] as const
                  ).map(({ label, preset }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        const newItem: CustomStudyModuleItem = {
                          id: `cmod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                          ...preset,
                          visible: true,
                        };
                        setConfig({
                          ...config,
                          customStudyModules: {
                            ...config.customStudyModules,
                            items: [...config.customStudyModules.items, newItem],
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Custom Modules List */}
                <div className="mt-4 space-y-3">
                  {config.customStudyModules.items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                      No custom Study Module tabs created yet. Click any preset above to add one!
                    </div>
                  ) : (
                    config.customStudyModules.items.map((mod, idx) => {
                      const updateMod = (patch: Partial<CustomStudyModuleItem>) => {
                        const next = [...config.customStudyModules.items];
                        next[idx] = { ...next[idx], ...patch };
                        setConfig({
                          ...config,
                          customStudyModules: { ...config.customStudyModules, items: next },
                        });
                      };

                      const moveMod = (dir: -1 | 1) => {
                        const list = [...config.customStudyModules.items];
                        const target = idx + dir;
                        if (target < 0 || target >= list.length) return;
                        const [item] = list.splice(idx, 1);
                        list.splice(target, 0, item);
                        setConfig({
                          ...config,
                          customStudyModules: { ...config.customStudyModules, items: list },
                        });
                      };

                      const colorSwatch: Record<CustomStudyModuleColor, string> = {
                        green: "bg-emerald-100 text-emerald-700",
                        blue: "bg-blue-100 text-blue-700",
                        purple: "bg-purple-100 text-purple-700",
                        orange: "bg-orange-100 text-orange-700",
                        teal: "bg-teal-100 text-teal-700",
                        yellow: "bg-amber-100 text-amber-700",
                        pink: "bg-pink-100 text-pink-700",
                      };

                      return (
                        <div
                          key={mod.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-200 text-xs font-black text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                {idx + 1}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                                  colorSwatch[mod.color] || colorSwatch.blue
                                }`}
                              >
                                {mod.icon === "globe" && <Globe className="h-3 w-3" />}
                                {mod.icon === "zap" && <Zap className="h-3 w-3" />}
                                {mod.icon === "target" && <Target className="h-3 w-3" />}
                                {mod.icon === "file" && <FileText className="h-3 w-3" />}
                                {mod.icon === "clock" && <Clock className="h-3 w-3" />}
                                {mod.icon === "bookmark" && <Bookmark className="h-3 w-3" />}
                                {mod.icon === "book" && <BookOpen className="h-3 w-3" />}
                                {mod.title || "Untitled Tab"}
                              </span>
                              <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                {mod.layout === "wide" ? "Wide Card" : "Half Card"}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <label className="mr-1 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={mod.visible !== false}
                                  onChange={(e) => updateMod({ visible: e.target.checked })}
                                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                                />
                                Visible
                              </label>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveMod(-1)}
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === config.customStudyModules.items.length - 1}
                                onClick={() => moveMod(1)}
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfig({
                                    ...config,
                                    customStudyModules: {
                                      ...config.customStudyModules,
                                      items: config.customStudyModules.items.filter(
                                        (m) => m.id !== mod.id
                                      ),
                                    },
                                  })
                                }
                                className="rounded border border-rose-200 bg-white p-1 text-rose-500 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-slate-900"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Tab Title
                              </label>
                              <input
                                type="text"
                                value={mod.title}
                                onChange={(e) => updateMod({ title: e.target.value })}
                                placeholder="e.g. Current Affairs"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Subtitle
                              </label>
                              <input
                                type="text"
                                value={mod.subtitle}
                                onChange={(e) => updateMod({ subtitle: e.target.value })}
                                placeholder="Short 1-line description"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Bottom Tag
                              </label>
                              <input
                                type="text"
                                value={mod.tag}
                                onChange={(e) => updateMod({ tag: e.target.value })}
                                placeholder="NEW / LIVE / PDF"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Card Width Layout
                              </label>
                              <select
                                value={mod.layout}
                                onChange={(e) =>
                                  updateMod({ layout: e.target.value as "half" | "wide" })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                <option value="half">Half Tile (2-Column Grid)</option>
                                <option value="wide">Full Width Wide Card</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Placement (v1.2.34+)
                              </label>
                              <select
                                value={mod.placement || "after_built_in"}
                                onChange={(e) =>
                                  updateMod({
                                    placement: e.target.value as CustomStudyModulePlacement,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                <option value="after_built_in">After Built-in Cards</option>
                                <option value="before_analytics">Above My Analytics</option>
                                <option value="before_built_in">Top (Before Built-in)</option>
                              </select>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Action on Tap
                              </label>
                              <select
                                value={mod.actionType}
                                onChange={(e) =>
                                  updateMod({
                                    actionType: e.target.value as CustomStudyModuleActionType,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                <option value="note_web">In-App WebView / PDF Reader</option>
                                <option value="cbt_subject">Rapid 15-Q Subject CBT Quiz</option>
                                <option value="question_bank">Topic-Wise Question Bank</option>
                                <option value="saved_vault">Saved Vault &amp; Bookmarks</option>
                                <option value="notes">Notes &amp; PDFs Study Hub</option>
                                <option value="papers">PYQ Papers Screen</option>
                                <option value="syllabus">Syllabus Tracker Screen</option>
                                <option value="daily_quiz">Daily Free Quiz</option>
                                <option value="speed_test">Speed Test Screen</option>
                                <option value="current_affairs">Current Affairs (Native Screen)</option>
                                <option value="progress">My Analytics Screen</option>
                                <option value="tools">Aspirant Tools Hub (WebView Synced)</option>
                                <option value="focus_timer">Focus Study Timer (Pomodoro)</option>
                                <option value="url">In-App WebView URL</option>
                                <option value="external_url">External Browser (Chrome / AdSense-safe)</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Icon
                              </label>
                              <select
                                value={mod.icon}
                                onChange={(e) =>
                                  updateMod({ icon: e.target.value as CustomStudyModuleIcon })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                <option value="book">Book (Notes)</option>
                                <option value="zap">Zap (Quiz / Fast)</option>
                                <option value="target">Target (Goal / Bank)</option>
                                <option value="file">File (Paper / Formula)</option>
                                <option value="clock">Clock (Timed / Daily)</option>
                                <option value="bookmark">Bookmark (Saved)</option>
                                <option value="globe">Globe (Web / Current Affairs)</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Pastel Color Theme
                              </label>
                              <select
                                value={mod.color}
                                onChange={(e) =>
                                  updateMod({ color: e.target.value as CustomStudyModuleColor })
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                <option value="green">Emerald Green</option>
                                <option value="blue">Sky Blue</option>
                                <option value="purple">Royal Purple</option>
                                <option value="orange">Vibrant Orange</option>
                                <option value="teal">Ocean Teal</option>
                                <option value="yellow">Warm Amber</option>
                                <option value="pink">Rose Pink</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                {mod.actionType === "note_web" ||
                                mod.actionType === "url" ||
                                mod.actionType === "external_url"
                                  ? "Target Page / PDF URL"
                                  : mod.actionType === "cbt_subject" ||
                                      mod.actionType === "question_bank"
                                    ? "Subject Key / Filter (Optional)"
                                    : "Target Argument (Optional)"}
                              </label>
                              {mod.actionType === "question_bank" ? (
                                <select
                                  value={mod.actionTarget || ""}
                                  onChange={(e) => updateMod({ actionTarget: e.target.value })}
                                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                >
                                  <option value="">All Subjects</option>
                                  <option value="quant">Quantitative Aptitude</option>
                                  <option value="reasoning">Reasoning</option>
                                  <option value="english">English Comprehension</option>
                                  <option value="ga">General Awareness</option>
                                  <option value="computer">Computer</option>
                                </select>
                              ) : mod.actionType === "cbt_subject" ? (
                                <select
                                  value={mod.actionTarget || "General Awareness"}
                                  onChange={(e) => updateMod({ actionTarget: e.target.value })}
                                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                >
                                  <option value="General Awareness">General Awareness</option>
                                  <option value="Quantitative Aptitude">Quantitative Aptitude</option>
                                  <option value="Reasoning">General Intelligence &amp; Reasoning</option>
                                  <option value="English Comprehension">English Comprehension</option>
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={mod.actionTarget || ""}
                                  onChange={(e) => updateMod({ actionTarget: e.target.value })}
                                  placeholder={
                                    mod.actionType === "note_web" || mod.actionType === "url"
                                      ? "https://ssczone.com/..."
                                      : "Not needed for built-in tab"
                                  }
                                  disabled={
                                    mod.actionType !== "note_web" && mod.actionType !== "url"
                                  }
                                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:disabled:bg-slate-800/50"
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Banners List */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Home Screen Carousel Banners
                    </h2>
                    <p className="text-xs text-slate-500">
                      Swipeable hero cards shown when Display Home Carousel Banners is ON.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const newBanners = [
                        ...config.homeBanners,
                        {
                          id: `b_${Date.now()}`,
                          title: "New Exam Series",
                          subtitle: "Solve practice sets now",
                          badge: "NEW",
                          gradient: ["#1e3a8a", "#3b82f6"],
                          actionType: "papers",
                        },
                      ];
                      setConfig({ ...config, homeBanners: newBanners });
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Banner
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  {config.homeBanners.map((banner, idx) => (
                    <div
                      key={banner.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Title
                              </label>
                              <input
                                type="text"
                                value={banner.title}
                                onChange={(e) => {
                                  const updated = [...config.homeBanners];
                                  updated[idx].title = e.target.value;
                                  setConfig({ ...config, homeBanners: updated });
                                }}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Badge
                              </label>
                              <input
                                type="text"
                                value={banner.badge}
                                onChange={(e) => {
                                  const updated = [...config.homeBanners];
                                  updated[idx].badge = e.target.value;
                                  setConfig({ ...config, homeBanners: updated });
                                }}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                Action
                              </label>
                              <select
                                value={banner.actionType}
                                onChange={(e) => {
                                  const updated = [...config.homeBanners];
                                  updated[idx].actionType = e.target.value;
                                  setConfig({ ...config, homeBanners: updated });
                                }}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              >
                                <option value="papers">Papers</option>
                                <option value="daily_quiz">Daily Quiz</option>
                                <option value="syllabus">Syllabus</option>
                                <option value="notes">Notes</option>
                              </select>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={banner.subtitle}
                            onChange={(e) => {
                              const updated = [...config.homeBanners];
                              updated[idx].subtitle = e.target.value;
                              setConfig({ ...config, homeBanners: updated });
                            }}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <button
                          onClick={() => {
                            const filtered = config.homeBanners.filter((b) => b.id !== banner.id);
                            setConfig({ ...config, homeBanners: filtered });
                          }}
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FEATURE & TOOL SWITCHES + MAINTENANCE (C) */}
          {activeTab === "features" && (
            <div className="space-y-6">
              {/* Tool Master Gate (C) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Remote Module &amp; Tool Gate (C)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.toolSwitches.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.toolSwitches.enabled ? "ENFORCED" : "OFF (ALL ACTIVE)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Turn Master Gate ON only when you want the switches below to hide or lock modules.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.toolSwitches.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          toolSwitches: { ...config.toolSwitches, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    {
                      scope: "features",
                      key: "dailyQuizEnabled",
                      title: "Daily Free Quiz",
                      desc: "Show/enable Daily Free Quiz module",
                    },
                    {
                      scope: "features",
                      key: "syllabusTrackerEnabled",
                      title: "Interactive Syllabus Tracker",
                      desc: "Show/enable chapter checklist & progress sync",
                    },
                    {
                      scope: "features",
                      key: "papersEnabled",
                      title: "Previous Year Papers",
                      desc: "Show/enable PYQ shift mocks & study mode",
                    },
                    {
                      scope: "features",
                      key: "notesEnabled",
                      title: "Notes & PDFs Hub",
                      desc: "Show/enable chapter PDFs & study notes",
                    },
                    {
                      scope: "toolSwitches",
                      key: "speedTestEnabled",
                      title: "Speed Test",
                      desc: "Allow timed 10/15/25 Q speed challenges",
                    },
                    {
                      scope: "toolSwitches",
                      key: "questionBankEnabled",
                      title: "Topic-Wise Question Bank",
                      desc: "Allow subject & topic MCQ practice",
                    },
                    {
                      scope: "toolSwitches",
                      key: "offlineDownloadEnabled",
                      title: "Offline Paper Saving",
                      desc: "Allow downloading shift papers offline",
                    },
                    {
                      scope: "toolSwitches",
                      key: "aiTranslationEnabled",
                      title: "On-Device Hindi Translation",
                      desc: "Allow dynamic Hindi toggle translation",
                    },
                  ].map((item) => {
                    const checked =
                      item.scope === "features"
                        ? (config.features as any)[item.key]
                        : (config.toolSwitches as any)[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 dark:border-slate-800"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">{item.desc}</p>
                        </div>
                        <label className="relative inline-flex cursor-pointer items-center">
                          <input
                            type="checkbox"
                            checked={Boolean(checked)}
                            onChange={(e) => {
                              if (item.scope === "features") {
                                setConfig({
                                  ...config,
                                  features: { ...config.features, [item.key]: e.target.checked },
                                });
                              } else {
                                setConfig({
                                  ...config,
                                  toolSwitches: {
                                    ...config.toolSwitches,
                                    [item.key]: e.target.checked,
                                  },
                                });
                              }
                            }}
                            className="peer sr-only"
                          />
                          <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                        </label>
                      </div>
                    );
                  })}
                </div>

                {/* Maintenance Mode */}
                <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                        Emergency Maintenance Mode
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-400">
                        Locks the entire app with a maintenance notice.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.features.maintenanceMode}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            features: { ...config.features, maintenanceMode: e.target.checked },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-rose-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  {config.features.maintenanceMode && (
                    <div className="mt-3">
                      <label className="text-xs font-bold text-rose-900 dark:text-rose-200">
                        Maintenance Message
                      </label>
                      <input
                        type="text"
                        value={config.features.maintenanceMessage ?? ""}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            features: { ...config.features, maintenanceMessage: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs text-rose-950 dark:border-rose-800 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>

                {/* Exam Timer Defaults (Sectional 15m/Sec vs Composite 60m — Web & Android App) */}
                <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50/40 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-3 dark:border-blue-900/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          CBT Exam Timer Policy (Sectional vs Composite)
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            config.examTimerPolicy.enabled
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {config.examTimerPolicy.enabled ? "LIVE SYNCED" : "USING APP FALLBACK"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Decide default timer per exam (15m/section locked vs 60m composite) across both Website and Android App. Future exams automatically inherit the Global Default below or can be customized anytime.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.examTimerPolicy.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            examTimerPolicy: {
                              ...config.examTimerPolicy,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  {/* Global Default Rule for Unconfigured / Future Exams */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                          Global Default Rule (For New / Unlisted Exams)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Applied automatically whenever a new exam is added in /admin/exams
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={config.examTimerPolicy.defaultRule.defaultTimerMode}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              examTimerPolicy: {
                                ...config.examTimerPolicy,
                                defaultRule: {
                                  ...config.examTimerPolicy.defaultRule,
                                  defaultTimerMode: e.target.value as ExamTimerMode,
                                },
                              },
                            })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="sectional">Sectional Timer (Section Locked)</option>
                          <option value="composite">Composite Timer (Free Switch)</option>
                        </select>

                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={config.examTimerPolicy.defaultRule.sectionMinutes}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                examTimerPolicy: {
                                  ...config.examTimerPolicy,
                                  defaultRule: {
                                    ...config.examTimerPolicy.defaultRule,
                                    sectionMinutes: Math.max(1, Number(e.target.value) || 15),
                                  },
                                },
                              })
                            }
                            className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <span className="text-[11px] font-semibold text-slate-500">m/sec</span>
                        </div>

                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={config.examTimerPolicy.defaultRule.allowStudentSwitch}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                examTimerPolicy: {
                                  ...config.examTimerPolicy,
                                  defaultRule: {
                                    ...config.examTimerPolicy.defaultRule,
                                    allowStudentSwitch: e.target.checked,
                                  },
                                },
                              })
                            }
                          />
                          Allow Student Toggle
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Per-Exam Rules List (Live DB Exams + Preconfigured + Custom Future Slugs) */}
                  <div className="mt-3 space-y-2">
                    {(() => {
                      const examRowMap = new Map<string, string>();
                      examOptions.forEach((ex) => examRowMap.set(ex.slug, ex.label));
                      (telemetry?.exams || []).forEach((ex) => {
                        if (ex.slug) examRowMap.set(ex.slug.toLowerCase(), ex.title || ex.slug);
                      });
                      Object.keys(config.examTimerPolicy.byExam || {}).forEach((slug) => {
                        if (!examRowMap.has(slug)) examRowMap.set(slug, slug.toUpperCase());
                      });

                      const updateExamRule = (slug: string, patch: Partial<ExamTimerRule>) => {
                        const existing =
                          config.examTimerPolicy.byExam[slug] ||
                          config.examTimerPolicy.defaultRule;
                        setConfig({
                          ...config,
                          examTimerPolicy: {
                            ...config.examTimerPolicy,
                            byExam: {
                              ...config.examTimerPolicy.byExam,
                              [slug]: {
                                ...existing,
                                ...patch,
                              },
                            },
                          },
                        });
                      };

                      const removeExamRule = (slug: string) => {
                        const nextMap = { ...config.examTimerPolicy.byExam };
                        delete nextMap[slug];
                        setConfig({
                          ...config,
                          examTimerPolicy: {
                            ...config.examTimerPolicy,
                            byExam: nextMap,
                          },
                        });
                      };

                      return Array.from(examRowMap.entries()).map(([slug, label]) => {
                        const explicitRule = config.examTimerPolicy.byExam[slug];
                        const effRule = explicitRule || config.examTimerPolicy.defaultRule;
                        return (
                          <div
                            key={slug}
                            className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <div className="min-w-[140px]">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  {label}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800">
                                  {slug}
                                </span>
                              </div>
                              <p className="text-[10.5px] text-slate-500">
                                {explicitRule
                                  ? `Custom rule (${effRule.defaultTimerMode === "sectional" ? `${effRule.sectionMinutes}m/sec locked` : `${effRule.compositeMinutes || 60}m composite`})`
                                  : "Inherits Global Default"}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={effRule.defaultTimerMode}
                                onChange={(e) =>
                                  updateExamRule(slug, {
                                    defaultTimerMode: e.target.value as ExamTimerMode,
                                  })
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              >
                                <option value="sectional">Sectional (Locked)</option>
                                <option value="composite">Composite (Free Switch)</option>
                              </select>

                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={120}
                                  value={effRule.sectionMinutes}
                                  onChange={(e) =>
                                    updateExamRule(slug, {
                                      sectionMinutes: Math.max(1, Number(e.target.value) || 15),
                                    })
                                  }
                                  className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                                <span className="text-[10.5px] text-slate-500">m/sec</span>
                              </div>

                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  max={240}
                                  value={effRule.compositeMinutes ?? 0}
                                  onChange={(e) =>
                                    updateExamRule(slug, {
                                      compositeMinutes: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  title="Composite total mins (0 = paper duration)"
                                  className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                                <span className="text-[10.5px] text-slate-500">tot m</span>
                              </div>

                              <label className="flex cursor-pointer items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={effRule.allowStudentSwitch}
                                  onChange={(e) =>
                                    updateExamRule(slug, {
                                      allowStudentSwitch: e.target.checked,
                                    })
                                  }
                                />
                                Allow Switch
                              </label>

                              {explicitRule && !examOptions.some((x) => x.slug === slug) && (
                                <button
                                  type="button"
                                  onClick={() => removeExamRule(slug)}
                                  className="rounded-md p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                                  title="Remove custom slug rule"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Quick Add Future Exam Rule */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newPolicyExamSlug}
                      onChange={(e) => setNewPolicyExamSlug(e.target.value)}
                      placeholder="Pre-add future exam slug (e.g. ssc-steno, ssc-je)"
                      className="flex-1 min-w-[210px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cleanSlug = newPolicyExamSlug
                          .trim()
                          .toLowerCase()
                          .replace(/\s+/g, "-");
                        if (!cleanSlug) {
                          toast.error("Enter an exam slug first");
                          return;
                        }
                        setConfig({
                          ...config,
                          examTimerPolicy: {
                            ...config.examTimerPolicy,
                            byExam: {
                              ...config.examTimerPolicy.byExam,
                              [cleanSlug]: {
                                ...config.examTimerPolicy.defaultRule,
                              },
                            },
                          },
                        });
                        setNewPolicyExamSlug("");
                        toast.success(`Added timer policy for ${cleanSlug}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Exam Rule
                    </button>
                  </div>
                </div>

                {/* Exam Marking Scheme Policy (#1) */}
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3 dark:border-emerald-900/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-emerald-600" />
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Exam Marking Scheme (+Correct / -Negative)
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            config.examMarkingPolicy.enabled
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {config.examMarkingPolicy.enabled ? "LIVE SYNCED" : "DEFAULT SCHEME"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Control per-exam positive &amp; negative marks across both Website CBT and Android App without updating code.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.examMarkingPolicy.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            examMarkingPolicy: {
                              ...config.examMarkingPolicy,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  <div className="mt-3 space-y-2">
                    {Object.entries(config.examMarkingPolicy.byExam).map(([slug, rule]) => (
                      <div
                        key={slug}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <span className="text-xs font-extrabold uppercase text-slate-800 dark:text-white">
                          {slug}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            +Marks
                            <input
                              type="number"
                              step="0.25"
                              min="0.5"
                              max="20"
                              value={rule.positiveMarks}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  examMarkingPolicy: {
                                    ...config.examMarkingPolicy,
                                    byExam: {
                                      ...config.examMarkingPolicy.byExam,
                                      [slug]: {
                                        ...rule,
                                        positiveMarks: Math.max(0.5, Number(e.target.value) || 1),
                                      },
                                    },
                                  },
                                })
                              }
                              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </label>
                          <label className="flex items-center gap-1 text-[11px] font-bold text-rose-600">
                            -Neg
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              max="10"
                              value={rule.negativeMarks}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  examMarkingPolicy: {
                                    ...config.examMarkingPolicy,
                                    byExam: {
                                      ...config.examMarkingPolicy.byExam,
                                      [slug]: {
                                        ...rule,
                                        negativeMarks: Math.max(0, Number(e.target.value) || 0),
                                      },
                                    },
                                  },
                                })
                              }
                              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newMarkingSlug}
                      onChange={(e) => setNewMarkingSlug(e.target.value)}
                      placeholder="Add exam/tier slug (e.g. rrb-ntpc, ssc-chsl-tier-2)"
                      className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cleanSlug = newMarkingSlug.trim().toLowerCase().replace(/\s+/g, "-");
                        if (!cleanSlug) return;
                        setConfig({
                          ...config,
                          examMarkingPolicy: {
                            ...config.examMarkingPolicy,
                            byExam: {
                              ...config.examMarkingPolicy.byExam,
                              [cleanSlug]: {
                                ...(config.examMarkingPolicy.defaultRule || {
                                  positiveMarks: 2,
                                  negativeMarks: 0.5,
                                }),
                              },
                            },
                          },
                        });
                        setNewMarkingSlug("");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Marking Rule
                    </button>
                  </div>
                </div>

                {/* Focus Timer Presets & Study Goal Defaults (#3a) */}
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/40 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 pb-3 dark:border-amber-900/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-amber-600" />
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Focus Timer Presets &amp; Daily Goal Default
                        </h3>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Manage Focus Timer session buttons and default daily study goal (mins).
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.focusTimerConfig.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            focusTimerConfig: {
                              ...config.focusTimerConfig,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-amber-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 dark:bg-slate-900">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Default Daily Study Goal (Minutes)
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={600}
                      value={config.focusTimerConfig.defaultDailyGoalMinutes}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          focusTimerConfig: {
                            ...config.focusTimerConfig,
                            defaultDailyGoalMinutes: Math.max(15, Number(e.target.value) || 120),
                          },
                        })
                      }
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="mt-3 space-y-2">
                    {config.focusTimerConfig.presets.map((preset, idx) => (
                      <div
                        key={preset.id}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <input
                          type="text"
                          value={preset.labelEn}
                          placeholder="English label"
                          onChange={(e) => {
                            const next = [...config.focusTimerConfig.presets];
                            next[idx] = { ...preset, labelEn: e.target.value };
                            setConfig({
                              ...config,
                              focusTimerConfig: { ...config.focusTimerConfig, presets: next },
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs sm:col-span-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <input
                          type="text"
                          value={preset.labelHi}
                          placeholder="Hindi label"
                          onChange={(e) => {
                            const next = [...config.focusTimerConfig.presets];
                            next[idx] = { ...preset, labelHi: e.target.value };
                            setConfig({
                              ...config,
                              focusTimerConfig: { ...config.focusTimerConfig, presets: next },
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs sm:col-span-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={preset.minutes}
                          onChange={(e) => {
                            const next = [...config.focusTimerConfig.presets];
                            next[idx] = {
                              ...preset,
                              minutes: Math.max(1, Number(e.target.value) || 25),
                            };
                            setConfig({
                              ...config,
                              focusTimerConfig: { ...config.focusTimerConfig, presets: next },
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-bold sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <select
                          value={preset.mode}
                          onChange={(e) => {
                            const next = [...config.focusTimerConfig.presets];
                            next[idx] = {
                              ...preset,
                              mode: e.target.value === "break" ? "break" : "focus",
                            };
                            setConfig({
                              ...config,
                              focusTimerConfig: { ...config.focusTimerConfig, presets: next },
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="focus">Focus</option>
                          <option value="break">Break</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (config.focusTimerConfig.presets.length <= 1) return;
                            const next = config.focusTimerConfig.presets.filter(
                              (p) => p.id !== preset.id
                            );
                            setConfig({
                              ...config,
                              focusTimerConfig: { ...config.focusTimerConfig, presets: next },
                            });
                          }}
                          className="flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 sm:col-span-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextItem: FocusTimerPresetItem = {
                        id: `preset_${Date.now()}`,
                        labelEn: "30m Sprint",
                        labelHi: "30 मि स्प्रिंट",
                        minutes: 30,
                        mode: "focus",
                      };
                      setConfig({
                        ...config,
                        focusTimerConfig: {
                          ...config.focusTimerConfig,
                          presets: [...config.focusTimerConfig.presets, nextItem],
                        },
                      });
                    }}
                    className="mt-3 inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-500"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Timer Preset
                  </button>
                </div>

                {/* Live Sync Shortcut to Candidate Tools CMS */}
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-900/50 dark:bg-indigo-950/30">
                  <div>
                    <p className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                      Candidate Web Tools (Live Synced with Android App)
                    </p>
                    <p className="text-xs text-indigo-700 dark:text-indigo-300">
                      Add Age Calculator, Rank Predictor, Photo Resizer or any new tool link once — updates Website &amp; App in-app WebView together.
                    </p>
                  </div>
                  <Link
                    href="/admin/tools"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
                  >
                    <span>Manage Candidate Tools</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REMOTE SYLLABUS MASTER SYNC (D) */}
          {activeTab === "syllabus" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Remote Syllabus Sync (D)
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        config.syllabusSync.enabled
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {config.syllabusSync.enabled ? "SYNC ENABLED" : "OFF (LOCAL BUNDLE)"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Push new exam chapters or hide outdated chapters remotely without rebuilding the APK.
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={config.syllabusSync.enabled}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        syllabusSync: { ...config.syllabusSync, enabled: e.target.checked },
                      })
                    }
                    className="peer sr-only"
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                </label>
              </div>

              <div className="mt-4 space-y-5">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Target Exam Syllabus
                  </label>
                  <select
                    value={selectedSylExam}
                    onChange={(e) => setSelectedSylExam(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {examOptions.map((ex) => (
                      <option key={ex.slug} value={ex.slug}>
                        {ex.label} ({ex.slug})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Add Chapter Builder */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    Add Remote Chapter to {selectedSylExam.toUpperCase()}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <select
                      value={newChapSubj}
                      onChange={(e) => setNewChapSubj(e.target.value as any)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="quant">Quantitative Aptitude</option>
                      <option value="reasoning">Reasoning</option>
                      <option value="english">English</option>
                      <option value="ga">General Awareness</option>
                      <option value="computer">Computer Knowledge</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Category (e.g. Arithmetic)"
                      value={newChapCat}
                      onChange={(e) => setNewChapCat(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Chapter Title (English)"
                      value={newChapName}
                      onChange={(e) => setNewChapName(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Hindi Name (Optional)"
                      value={newChapHindi}
                      onChange={(e) => setNewChapHindi(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Expected Qs (e.g. 2-3 Qs)"
                      value={newChapExpQ}
                      onChange={(e) => setNewChapExpQ(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={newChapHighWt}
                        onChange={(e) => setNewChapHighWt(e.target.checked)}
                      />
                      High Weightage Chapter
                    </label>
                  </div>
                  <button
                    onClick={() => {
                      if (!newChapName.trim()) {
                        toast.error("Enter a chapter title first");
                        return;
                      }
                      const chapter: RemoteSyllabusAddedChapter = {
                        id: `remote_${selectedSylExam}_${Date.now()}`,
                        subjectId: newChapSubj,
                        category: newChapCat.trim() || "Added Topics",
                        name: newChapName.trim(),
                        hindi_name: newChapHindi.trim() || newChapName.trim(),
                        high_weightage: newChapHighWt,
                        expected_questions: newChapExpQ.trim() || "1-2 Qs",
                      };
                      updateSylOverride({
                        addedChapters: [...activeSylOverride.addedChapters, chapter],
                      });
                      setNewChapName("");
                      setNewChapHindi("");
                    }}
                    className="mt-3 flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Remote Chapter
                  </button>
                </div>

                {/* Added Chapters List */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Remote Chapters Added for {selectedSylExam.toUpperCase()} (
                    {activeSylOverride.addedChapters.length})
                  </p>
                  {activeSylOverride.addedChapters.length === 0 ? (
                    <p className="text-xs text-slate-500">No remote chapters added yet.</p>
                  ) : (
                    activeSylOverride.addedChapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {ch.name}
                          </span>
                          <span className="ml-2 text-slate-500">
                            [{ch.subjectId} · {ch.category}]
                          </span>
                        </div>
                        <button
                          onClick={() =>
                            updateSylOverride({
                              addedChapters: activeSylOverride.addedChapters.filter(
                                (item) => item.id !== ch.id
                              ),
                            })
                          }
                          className="text-rose-500 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Hidden Chapter IDs */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Hidden Chapter IDs (Comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. quant_old_topic, gk_misc"
                    value={activeSylOverride.hiddenChapterIds.join(", ")}
                    onChange={(e) =>
                      updateSylOverride({
                        hiddenChapterIds: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ADS & PACKAGES CONNECTION (G) */}
          {activeTab === "monetization" && (
            <div className="space-y-6">
              {/* Ads Control */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Mobile Ads &amp; Promo Slots (G)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.adsControl.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.adsControl.enabled ? "ACTIVE" : "OFF (NO ADS IN APP)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Syncs promo/affiliate cards from your Web Ads dashboard to mobile placements.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.adsControl.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          adsControl: { ...config.adsControl, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { key: "syncFromWebAds", label: "Sync Live Web Ad Slots (/admin/ads)" },
                    { key: "showInHome", label: "Show Promo Card on Mobile Home" },
                    { key: "showInQuestionBank", label: "Show Promo in Question Bank Feed" },
                    { key: "showAfterResult", label: "Show Promo on Test Result Screen" },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean((config.adsControl as any)[opt.key])}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            adsControl: { ...config.adsControl, [opt.key]: e.target.checked },
                          })
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Fallback Promo Title"
                    value={config.adsControl.customPromo.title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        adsControl: {
                          ...config.adsControl,
                          customPromo: {
                            ...config.adsControl.customPromo,
                            title: e.target.value,
                          },
                        },
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Target URL (https://ssczone.com/pricing)"
                    value={config.adsControl.customPromo.targetUrl}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        adsControl: {
                          ...config.adsControl,
                          customPromo: {
                            ...config.adsControl.customPromo,
                            targetUrl: e.target.value,
                          },
                        },
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Connected Web Ad Slots ({telemetry?.adsSummary?.slots?.length || 0})
                    </p>
                    <Link
                      href="/admin/ads"
                      className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                    >
                      Manage Web Ads <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(telemetry?.adsSummary?.slots || []).map((s) => (
                      <span
                        key={s.id}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          s.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {s.id} ({s.type})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Google AdMob Remote Control (Anti-Frustration & Policy-Safe) */}
              {(() => {
                const admob = config.adsControl.admob || {
                  enabled: false,
                  useTestAds: true,
                  publisherId: "pub-3064744425238025",
                  bannerEnabled: true,
                  nativeEnabled: true,
                  nativeInterval: 5,
                  resultRectEnabled: true,
                  interstitialEnabled: true,
                  interstitialCooldownMinutes: 10,
                  newUserGraceMinutes: 3,
                  rewardedEnabled: true,
                  rewardPassMinutes: 15,
                  speedTestResultEnabled: true,
                  questionBankFinishEnabled: true,
                  trackerBannerEnabled: true,
                  trackerDelayMinutes: 5,
                  appOpenEnabled: false,
                  appOpenCooldownHours: 4,
                  appOpenDelayHours: 24,
                  appOpenMaxPerDay: 2,
                  bannerUnitId: "",
                  nativeUnitId: "",
                  nativeAdvancedUnitId: "",
                  rectUnitId: "",
                  interstitialUnitId: "",
                  rewardedUnitId: "",
                  appOpenUnitId: "",
                };
                const patchAdMob = (patch: Partial<typeof admob>) =>
                  setConfig({
                    ...config,
                    adsControl: {
                      ...config.adsControl,
                      admob: { ...admob, ...patch },
                    },
                  });

                return (
                  <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-900/40 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <DollarSign className="h-4 w-4 text-amber-600" />
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Google AdMob Remote Control (All 5 Formats)
                          </h2>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              admob.enabled
                                ? admob.useTestAds
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {admob.enabled
                              ? admob.useTestAds
                                ? "ON (TEST IDS SAFE)"
                                : "LIVE ADS ACTIVE"
                              : "OFF"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          CBT Mock Exam hamesha 0 Ads rehta hai. app-ads.txt:{" "}
                          <a
                            href="/app-ads.txt"
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            /app-ads.txt
                          </a>
                        </p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={Boolean(admob.enabled)}
                          onChange={(e) => patchAdMob({ enabled: e.target.checked })}
                          className="peer sr-only"
                        />
                        <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-amber-500 peer-checked:after:translate-x-full dark:bg-slate-700" />
                      </label>
                    </div>

                    <div className="mt-4 space-y-4">
                      {/* Safe Test Mode Switch */}
                      <label className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900/40 dark:bg-amber-950/20">
                        <div>
                          <p className="font-bold text-amber-900 dark:text-amber-200">
                            Test Ads Mode (Recommended while testing!)
                          </p>
                          <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                            ON hone pe Google ke official Test IDs chalte hain — self-click ban risk zero. Real launch pe OFF karein.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={admob.useTestAds !== false}
                          onChange={(e) => patchAdMob({ useTestAds: e.target.checked })}
                          className="h-4 w-4 accent-amber-600"
                        />
                      </label>

                      {/* Format Toggles */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                          { key: "bannerEnabled" as const, label: "Adaptive Bottom Banner (Home/Bank/PDF)" },
                          { key: "nativeEnabled" as const, label: "Inline Feed Banner (Question Bank)" },
                          { key: "resultRectEnabled" as const, label: "Large 300×250 Banner (Result Screen)" },
                          { key: "interstitialEnabled" as const, label: "Video Interstitial (After Test Only)" },
                          { key: "rewardedEnabled" as const, label: "Rewarded Video (PDF / Save All Unlock)" },
                          { key: "speedTestResultEnabled" as const, label: "Speed Test Finish (Interstitial + 300×250)" },
                          { key: "questionBankFinishEnabled" as const, label: "Q-Bank Set Finish (Interstitial)" },
                          { key: "trackerBannerEnabled" as const, label: "Syllabus Tracker Banner (Delayed)" },
                          { key: "appOpenEnabled" as const, label: "App Open Ad (Day 2+, Max 2/Day)" },
                        ].map((item) => (
                          <label
                            key={item.key}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200"
                          >
                            <span>{item.label}</span>
                            <input
                              type="checkbox"
                              checked={Boolean(admob[item.key])}
                              onChange={(e) => patchAdMob({ [item.key]: e.target.checked })}
                              className="h-4 w-4 shrink-0 accent-blue-600"
                            />
                          </label>
                        ))}
                      </div>

                      {/* Anti-Frustration Cooldown Inputs */}
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Interstitial Cooldown (min)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={admob.interstitialCooldownMinutes}
                            onChange={(e) =>
                              patchAdMob({
                                interstitialCooldownMinutes: Math.max(1, Number(e.target.value) || 10),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            New User Grace (min)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={admob.newUserGraceMinutes}
                            onChange={(e) =>
                              patchAdMob({
                                newUserGraceMinutes: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Q-Bank Inline Every (Qs)
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={25}
                            value={admob.nativeInterval}
                            onChange={(e) =>
                              patchAdMob({
                                nativeInterval: Math.max(3, Number(e.target.value) || 5),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            App Open Cooldown (hrs)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={48}
                            value={admob.appOpenCooldownHours}
                            onChange={(e) =>
                              patchAdMob({
                                appOpenCooldownHours: Math.max(1, Number(e.target.value) || 4),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            App Open Start Delay (hrs)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={168}
                            value={admob.appOpenDelayHours ?? 24}
                            onChange={(e) =>
                              patchAdMob({
                                appOpenDelayHours: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            App Open Max / Day
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={admob.appOpenMaxPerDay ?? 2}
                            onChange={(e) =>
                              patchAdMob({
                                appOpenMaxPerDay: Math.max(1, Math.min(10, Number(e.target.value) || 2)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Tracker Banner Delay (min)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={admob.trackerDelayMinutes ?? 5}
                            onChange={(e) =>
                              patchAdMob({
                                trackerDelayMinutes: Math.max(1, Number(e.target.value) || 5),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Reward PDF Pass (min)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={admob.rewardPassMinutes ?? 15}
                            onChange={(e) =>
                              patchAdMob({
                                rewardPassMinutes: Math.max(1, Number(e.target.value) || 15),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Result Review Inline Gap (Qs)
                          </label>
                          <input
                            type="number"
                            min={10}
                            max={50}
                            value={admob.resultReviewInterval ?? 15}
                            onChange={(e) =>
                              patchAdMob({
                                resultReviewInterval: Math.max(10, Math.min(50, Number(e.target.value) || 15)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Result Review Max Inline Ads
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={5}
                            value={admob.resultReviewMaxAds ?? 3}
                            onChange={(e) =>
                              patchAdMob({
                                resultReviewMaxAds: Math.max(1, Math.min(5, Number(e.target.value) || 3)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            CA Feed Inline Ad Every (cards)
                          </label>
                          <input
                            type="number"
                            min={4}
                            max={15}
                            value={admob.caInlineAdEvery ?? 6}
                            onChange={(e) =>
                              patchAdMob({
                                caInlineAdEvery: Math.max(4, Math.min(15, Number(e.target.value) || 6)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            Session Interstitial After (min)
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={60}
                            value={admob.sessionInterstitialMinutes ?? 10}
                            onChange={(e) =>
                              patchAdMob({
                                sessionInterstitialMinutes: Math.max(3, Math.min(60, Number(e.target.value) || 10)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            PDF Exit Ad After (PDFs read)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={admob.pdfExitCountThreshold ?? 1}
                            onChange={(e) =>
                              patchAdMob({
                                pdfExitCountThreshold: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            PDF Open Ad Every (PDFs)
                          </label>
                          <input
                            type="number"
                            min={2}
                            max={20}
                            value={admob.pdfOpenCountThreshold ?? 5}
                            onChange={(e) =>
                              patchAdMob({
                                pdfOpenCountThreshold: Math.max(2, Math.min(20, Number(e.target.value) || 5)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            PDF Ad Min Gap (sec, ≥60s safe)
                          </label>
                          <input
                            type="number"
                            min={60}
                            max={600}
                            value={admob.pdfInterstitialCooldownSeconds ?? 60}
                            onChange={(e) =>
                              patchAdMob({
                                pdfInterstitialCooldownSeconds: Math.max(60, Math.min(600, Number(e.target.value) || 60)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>10m Session Interstitial</span>
                          <input
                            type="checkbox"
                            checked={admob.sessionInterstitialEnabled !== false}
                            onChange={(e) => patchAdMob({ sessionInterstitialEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>PDF Exit Ad (On Close)</span>
                          <input
                            type="checkbox"
                            checked={admob.pdfExitInterstitialEnabled !== false}
                            onChange={(e) => patchAdMob({ pdfExitInterstitialEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>PDF Open Ad (Every Nth PDF)</span>
                          <input
                            type="checkbox"
                            checked={admob.pdfOpenInterstitialEnabled !== false}
                            onChange={(e) => patchAdMob({ pdfOpenInterstitialEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>Note Page 300×250 Ad</span>
                          <input
                            type="checkbox"
                            checked={admob.noteRectEnabled !== false}
                            onChange={(e) => patchAdMob({ noteRectEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>Result Review Ads (15+ Qs)</span>
                          <input
                            type="checkbox"
                            checked={admob.resultReviewAdsEnabled !== false}
                            onChange={(e) => patchAdMob({ resultReviewAdsEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>CA Inline Ad (Native Only)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(admob.caInlineAdEnabled)}
                            onChange={(e) => patchAdMob({ caInlineAdEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold cursor-pointer dark:border-slate-700 dark:bg-slate-800/50">
                          <span>Note Offline Rewarded</span>
                          <input
                            type="checkbox"
                            checked={Boolean(admob.noteOfflineRewardedEnabled)}
                            onChange={(e) => patchAdMob({ noteOfflineRewardedEnabled: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                        </label>
                      </div>

                      {/* Real Ad Unit IDs (optional while in Test Mode) */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {[
                          { key: "publisherId" as const, label: "Publisher ID (app-ads.txt)", ph: "pub-3064744425238025" },
                          { key: "bannerUnitId" as const, label: "Banner Ad Unit ID", ph: "ca-app-pub-3064744425238025/..." },
                          { key: "nativeUnitId" as const, label: "Q-Bank Legacy Inline ID", ph: "ca-app-pub-3064744425238025/..." },
                          { key: "nativeAdvancedUnitId" as const, label: "Native Advanced Unit ID (CA / Vocab / Q-Bank)", ph: "ca-app-pub-3064744425238025/8020918527" },
                          { key: "rectUnitId" as const, label: "Result 300×250 Unit ID", ph: "ca-app-pub-3064744425238025/..." },
                          { key: "interstitialUnitId" as const, label: "Interstitial Unit ID", ph: "ca-app-pub-3064744425238025/..." },
                          { key: "rewardedUnitId" as const, label: "Rewarded Video Unit ID", ph: "ca-app-pub-3064744425238025/..." },
                          { key: "appOpenUnitId" as const, label: "App Open Unit ID (Optional)", ph: "ca-app-pub-3064744425238025/..." },
                        ].map((field) => (
                          <div key={field.key}>
                            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                              {field.label}
                            </label>
                            <input
                              type="text"
                              value={admob[field.key] || ""}
                              placeholder={field.ph}
                              onChange={(e) => patchAdMob({ [field.key]: e.target.value.trim() })}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Packages Control */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-600" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Mobile Packages &amp; Paywall Rules (G)
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          config.packagesControl.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {config.packagesControl.enabled ? "ACTIVE" : "OFF (ALL FREE)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Website Direct APK builds only (automatically disabled inside Google Play Store builds).
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.packagesControl.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          packagesControl: {
                            ...config.packagesControl,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Access Policy
                    </label>
                    <select
                      value={config.packagesControl.paywallMode}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          packagesControl: {
                            ...config.packagesControl,
                            paywallMode: e.target.value as any,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="banner_only">Show Upgrade Promo Only (No Lock)</option>
                      <option value="lock_premium_papers">Lock Papers Above Free Limit</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Free Papers Limit
                    </label>
                    <input
                      type="number"
                      value={config.packagesControl.freePapersLimit}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          packagesControl: {
                            ...config.packagesControl,
                            freePapersLimit: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Active Supabase Packages ({telemetry?.packages?.length || 0})
                    </p>
                    <Link
                      href="/admin/packages"
                      className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                    >
                      Edit Packages <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(telemetry?.packages || []).map((pkg) => (
                      <div
                        key={pkg.id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <span className="font-bold text-slate-900 dark:text-white">
                          {pkg.title}
                        </span>
                        <span className="font-extrabold text-emerald-600">
                          ₹{pkg.price} · {pkg.duration_days}d
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: TELEMETRY & USAGE SNAPSHOT (F) */}
          {activeTab === "telemetry" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Live App &amp; Database Telemetry (F)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Real-time Supabase snapshot across users, exams, tests, bookmarks &amp; reports.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCleanupDevices()}
                      disabled={cleaningDevices}
                      className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                      title="Silently checks Firebase tokens (validate_only=true, 0 notifications sent) and removes uninstalled phones"
                    >
                      <Trash2
                        className={`h-3.5 w-3.5 ${cleaningDevices ? "animate-pulse" : ""}`}
                      />
                      {cleaningDevices ? "Checking..." : "Clean Uninstalled"}
                    </button>
                    <button
                      onClick={() => {
                        void fetchTelemetry();
                        void fetchInstalledDevices();
                        void fetchGa4(true);
                      }}
                      disabled={loadingTelemetry || loadingInstalled}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingTelemetry || loadingInstalled ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Heartbeat Toggle (OFF by default) */}
                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Anonymous Mobile Launch Ping ({config.telemetry.enabled ? "ACTIVE" : "OFF"})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      While OFF, the app sends zero telemetry pings. Enable to track APK version breakdown.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.telemetry.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          telemetry: { ...config.telemetry, enabled: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                {/* 8 KPI Tiles */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Registered Users", val: telemetry?.counts?.users ?? 0, icon: Users },
                    { label: "Live PYQ Papers", val: telemetry?.counts?.papers ?? 0, icon: Layout },
                    { label: "Total Questions", val: telemetry?.counts?.questions ?? 0, icon: BookOpen },
                    { label: "Test Attempts", val: telemetry?.counts?.testAttempts ?? 0, icon: CheckCircle2 },
                    { label: "Cloud Bookmarks", val: telemetry?.counts?.bookmarks ?? 0, icon: Bell },
                    { label: "Syllabus Checkpoints", val: telemetry?.counts?.syllabusRows ?? 0, icon: BarChart3 },
                    { label: "Active Paid Subs", val: telemetry?.counts?.activeSubscriptions ?? 0, icon: Package },
                    { label: "Question Reports", val: telemetry?.counts?.reports ?? 0, icon: Flag },
                  ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                      <div
                        key={kpi.label}
                        className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-500">{kpi.label}</span>
                          <Icon className="h-3.5 w-3.5 text-indigo-500" />
                        </div>
                        <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">
                          {kpi.val.toLocaleString()}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Realtime Live Users — Separate App & Website Cards + 5+ Alert Status */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        📱 App Realtime Users (15m)
                      </p>
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <p className="mt-1.5 text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                      {telemetry?.pingSummary?.onlineNow15m ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Last 60 min: ~{telemetry?.pingSummary?.onlineNow60m ?? 0} devices · Today:{" "}
                      {telemetry?.pingSummary?.todayApproxDevices ?? 0} approx devices
                    </p>
                  </div>

                  <div className="rounded-xl border border-sky-300 bg-sky-50/70 p-4 dark:border-sky-800/60 dark:bg-sky-950/30">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-sky-800 dark:text-sky-300">
                        🌐 Website Realtime Users (15m)
                      </p>
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-500 animate-pulse" />
                    </div>
                    <p className="mt-1.5 text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                      {telemetry?.webLive?.onlineNow15m ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Last 60 min: ~{telemetry?.webLive?.onlineNow60m ?? 0} visitors · Logged in:{" "}
                      {telemetry?.webLive?.loggedInNow15m ?? 0} · Today:{" "}
                      {telemetry?.webLive?.todayApproxVisitors ?? 0} visitors
                    </p>
                    {(telemetry?.webLive?.topPages || []).length > 0 && (
                      <p className="mt-1 truncate text-[10px] text-sky-700/80 dark:text-sky-300/80">
                        Top:{" "}
                        {(telemetry?.webLive?.topPages || [])
                          .slice(0, 3)
                          .map((p) => `${p.path} (${p.hits})`)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                </div>

                {/* Combined 5+ Live Users Alert Summary */}
                <div
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    (telemetry?.combinedLive15m ?? 0) >= (telemetry?.liveAlerts?.threshold ?? 5)
                      ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
                      : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300"
                  }`}
                >
                  <span>
                    <strong className="font-black">
                      Combined Live (App + Web): {telemetry?.combinedLive15m ?? 0}
                    </strong>{" "}
                    · Auto-alert triggers at{" "}
                    <strong className="font-black">
                      {telemetry?.liveAlerts?.threshold ?? 5}+ active users
                    </strong>
                    {telemetry?.liveAlerts?.lastAlertAt
                      ? ` · Last alert: ${new Date(telemetry.liveAlerts.lastAlertAt).toLocaleString("en-IN")}`
                      : ""}
                  </span>
                  {(telemetry?.liveAlerts?.unreadCount ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
                      {telemetry?.liveAlerts?.unreadCount} Unread
                    </span>
                  )}
                </div>

                {/* Installed, Active, New Installs, Uninstalled & Web Push */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
                    <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                      All Installed Devices
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {telemetry?.registeredDevices?.total ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Play: {telemetry?.registeredDevices?.playCount ?? 0} · Web APK:{" "}
                      {telemetry?.registeredDevices?.websiteCount ?? 0} · Allowed:{" "}
                      {telemetry?.registeredDevices?.permGranted ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 dark:border-sky-900/40 dark:bg-sky-950/20">
                    <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                      Active Users (24h / 7d / 30d)
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {telemetry?.pingSummary?.todayApproxDevices ?? 0}{" "}
                      <span className="text-sm font-bold text-slate-500">
                        / {telemetry?.registeredDevices?.last7d ?? 0} /{" "}
                        {telemetry?.registeredDevices?.last30d ?? 0}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Today pings: {telemetry?.pingSummary?.todayPings ?? 0} · 7d:{" "}
                      {telemetry?.pingSummary?.last7dPings ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/20">
                    <p className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                      New Installs (24h / 7d)
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {telemetry?.registeredDevices?.newToday ?? 0}{" "}
                      <span className="text-sm font-bold text-slate-500">
                        / {telemetry?.registeredDevices?.newLast7d ?? 0}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {telemetry?.registeredDevices?.trackedFirstSeenCount
                        ? `Tracked devices: ${telemetry.registeredDevices.trackedFirstSeenCount}`
                        : "Counts new installs from now onward"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 dark:border-rose-900/40 dark:bg-rose-950/20">
                    <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      Uninstalled / Dead Removed
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {telemetry?.registeredDevices?.cleanupStats?.cumulativeUninstalled ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {telemetry?.registeredDevices?.cleanupStats?.lastCheckedAt
                        ? `Last check: ${new Date(
                            telemetry.registeredDevices.cleanupStats.lastCheckedAt
                          ).toLocaleString()} (last removed: ${
                            telemetry.registeredDevices.cleanupStats.uninstalledRemoved
                          })`
                        : 'Click "Clean Uninstalled" (0 notifications sent)'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      Web Push Subscribers
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {telemetry?.webPush?.totalSubscribers ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Mobile: {telemetry?.webPush?.mobileCount ?? 0} · Desktop:{" "}
                      {telemetry?.webPush?.desktopCount ?? 0} · 24h:{" "}
                      {telemetry?.webPush?.last24h ?? 0}
                    </p>
                  </div>
                </div>

                {/* Clear Installed Devices vs Accounts Breakdown (Zero Overlap!) */}
                <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2.5 dark:border-indigo-900/40">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Clear User Summary (App vs Website — No Confusion)
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Exact count of phones still having the app installed, logged-in vs guest, and registered accounts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchInstalledDevices()}
                      disabled={loadingInstalled}
                      className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3 w-3 ${loadingInstalled ? "animate-spin" : ""}`} />
                      {loadingInstalled ? "Loading..." : "Refresh List"}
                    </button>
                  </div>

                  {installedReport ? (
                    <>
                      <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-4">
                        <div className="rounded-lg border border-emerald-200 bg-white p-3 dark:border-emerald-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            App Installed Now
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                            {installedReport.summary.totalInstalled}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {installedReport.summary.loggedInDevices} Logged-in ·{" "}
                            {installedReport.summary.guestDevices} Guest
                          </p>
                        </div>

                        <div className="rounded-lg border border-sky-200 bg-white p-3 dark:border-sky-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                            Signed-up Accounts
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                            {installedReport.summary.totalSignedUpAccounts}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {installedReport.summary.uniqueLoggedInUsers} in app ·{" "}
                            {installedReport.summary.webOrInactiveAccounts} web/other
                          </p>
                        </div>

                        <div className="rounded-lg border border-violet-200 bg-white p-3 dark:border-violet-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-violet-700 dark:text-violet-300">
                            Approx Combined Users
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                            ~{installedReport.summary.approxCombinedUsers}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Accounts ({installedReport.summary.totalSignedUpAccounts}) + App Guests ({installedReport.summary.guestDevices})
                          </p>
                        </div>

                        <div className="rounded-lg border border-rose-200 bg-white p-3 dark:border-rose-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">
                            Uninstalled (Removed)
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                            {installedReport.summary.uninstalledRemoved}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Notif ON: {installedReport.summary.notifOnCount}/
                            {installedReport.summary.totalInstalled} · Play:{" "}
                            {installedReport.summary.playCount}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800">
                            <tr>
                              <th className="px-3 py-2">#</th>
                              <th className="px-3 py-2">User (Logged-in / Guest)</th>
                              <th className="px-3 py-2">Version</th>
                              <th className="px-3 py-2">Exam</th>
                              <th className="px-3 py-2">Notif</th>
                              <th className="px-3 py-2">Last Active</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {installedReport.devices.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="px-3 py-4 text-center text-slate-500">
                                  No registered devices found.
                                </td>
                              </tr>
                            ) : (
                              installedReport.devices.map((dev, idx) => (
                                <tr
                                  key={dev.id}
                                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                >
                                  <td className="px-3 py-2 font-bold text-slate-400">{idx + 1}</td>
                                  <td className="px-3 py-2">
                                    {dev.isGuest ? (
                                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                          Guest
                                        </span>
                                        <span className="font-mono text-[11px] text-slate-400">
                                          {dev.id}
                                        </span>
                                      </span>
                                    ) : (
                                      <div>
                                        <p className="font-bold text-slate-900 dark:text-white">
                                          {dev.userLabel}
                                        </p>
                                        {dev.email && (
                                          <p className="text-[10px] text-slate-500">{dev.email}</p>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-3 py-2">
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-bold text-indigo-700">
                                      v{dev.appVersion}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                                    {dev.examSlug}
                                  </td>
                                  <td className="px-3 py-2">
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                        dev.permissionGranted
                                          ? "bg-emerald-100 text-emerald-700"
                                          : "bg-slate-200 text-slate-600"
                                      }`}
                                    >
                                      {dev.permissionGranted ? "ON" : "OFF"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-[11px] text-slate-500">
                                    {dev.updatedAt
                                      ? new Date(dev.updatedAt).toLocaleString("en-IN", {
                                          day: "2-digit",
                                          month: "short",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                          hour12: true,
                                        })
                                      : "—"}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-2 text-[10px] text-slate-500">
                        Note: Exact lifetime store-wide installs &amp; uninstall rate appear in{" "}
                        <strong>Google Play Console → Statistics</strong>. Raw device tokens are
                        never exposed here.
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">
                      {loadingInstalled
                        ? "Loading installed devices breakdown..."
                        : 'Click "Refresh List" to load exact logged-in vs guest breakdown.'}
                    </p>
                  )}
                </div>

                {(telemetry?.registeredDevices?.total || 0) > 0 && (
                  <div className="mt-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Registered Devices by App Version
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Object.entries(telemetry!.registeredDevices!.byVersion || {}).map(
                        ([ver, cnt]) => (
                          <span
                            key={ver}
                            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            v{ver}: {cnt}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* App Ping Version & 7-Day Breakdown */}
                {telemetry?.pingSummary && telemetry.pingSummary.totalPings > 0 && (() => {
                  const sortedVersions = Object.entries(telemetry.pingSummary.byVersion || {}).sort(
                    ([a], [b]) => {
                      const pa = String(a).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
                      const pb = String(b).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
                      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
                        const d = (pb[i] || 0) - (pa[i] || 0);
                        if (d !== 0) return d;
                      }
                      return 0;
                    }
                  );
                  const visibleVersions = showAllPingVersions ? sortedVersions : sortedVersions.slice(0, 8);
                  const hiddenCount = Math.max(0, sortedVersions.length - visibleVersions.length);

                  const handleClearPings = async () => {
                    if (!window.confirm("Reset all Recorded Launch Pings? (Users, devices, papers & test attempts stay completely safe.)")) {
                      return;
                    }
                    try {
                      setClearingTelemetry(true);
                      const res = await fetch("/api/app-telemetry", { method: "DELETE" });
                      if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        toast.error(err?.error || "Failed to clear launch pings");
                        return;
                      }
                      toast.success("Launch pings reset!");
                      await fetchTelemetry();
                    } catch {
                      toast.error("Failed to clear launch pings");
                    } finally {
                      setClearingTelemetry(false);
                    }
                  };

                  return (
                  <div className="mt-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Recorded Launch Pings ({telemetry.pingSummary.totalPings})
                        <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                          · auto-keeps 30d &amp; latest 10 versions
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleClearPings()}
                        disabled={clearingTelemetry}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        {clearingTelemetry ? "Clearing..." : "Clear Pings"}
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {visibleVersions.map(([ver, cnt]) => (
                        <span
                          key={ver}
                          className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                        >
                          v{ver}: {cnt}
                        </span>
                      ))}
                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAllPingVersions(true)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        >
                          +{hiddenCount} older
                        </button>
                      )}
                      {showAllPingVersions && sortedVersions.length > 8 && (
                        <button
                          type="button"
                          onClick={() => setShowAllPingVersions(false)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        >
                          Show less
                        </button>
                      )}
                      {Object.entries(telemetry.pingSummary.byExam || {}).map(([ex, cnt]) => (
                        <span
                          key={ex}
                          className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"
                        >
                          {ex}: {cnt}
                        </span>
                      ))}
                    </div>
                    {(telemetry.pingSummary.dailyTrend?.length || 0) > 0 && (
                      <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
                        {telemetry.pingSummary.dailyTrend!.map((day) => (
                          <div
                            key={day.date}
                            className="rounded-lg bg-slate-50 px-1 py-2 dark:bg-slate-800/60"
                          >
                            <p className="text-[10px] font-bold text-slate-500">
                              {day.date.slice(5)}
                            </p>
                            <p className="text-xs font-black text-slate-900 dark:text-white">
                              {day.pings}
                            </p>
                            <p className="text-[9px] text-slate-400">~{day.approxUnique} dev</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  );
                })()}

                {/* Live Firebase Analytics (GA4 Property 571491405) */}
                <div className="mt-4 rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50/60 via-white to-amber-50/50 p-4 dark:border-orange-900/40 dark:from-orange-950/20 dark:via-slate-900 dark:to-amber-950/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-3 dark:border-orange-900/30">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Firebase Analytics Live (GA4 · {ga4?.propertyId || "571491405"})
                      </h3>
                      {ga4 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                          {ga4.realtime30m} Online (30m)
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => void fetchGa4(true)}
                      disabled={loadingGa4}
                      className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loadingGa4 ? "animate-spin" : ""}`} />
                      {loadingGa4 ? "Syncing..." : "Refresh GA4"}
                    </button>
                  </div>

                  {ga4Error ? (
                    <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      {ga4Error}
                    </p>
                  ) : !ga4 ? (
                    <p className="mt-3 text-xs text-slate-500">
                      {loadingGa4
                        ? "Fetching live Firebase Analytics..."
                        : "Click Refresh GA4 to load live analytics."}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                        <div className="rounded-lg border border-emerald-200 bg-white p-3 dark:border-emerald-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            Realtime (30m)
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                            {ga4.realtime30m}
                          </p>
                          <p className="text-[10px] text-slate-500">Active users right now</p>
                        </div>

                        <div className="rounded-lg border border-sky-200 bg-white p-3 dark:border-sky-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                            Active (Today / 7d / 30d)
                          </p>
                          <p className="mt-0.5 text-xl font-black text-slate-900 dark:text-white">
                            {ga4.today.activeUsers}{" "}
                            <span className="text-sm font-bold text-slate-400">
                              / {ga4.last7d.activeUsers} / {ga4.last30d.activeUsers}
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {ga4.last30d.sessions} sessions · {ga4.last30d.screenViews} views
                          </p>
                        </div>

                        <div className="rounded-lg border border-indigo-200 bg-white p-3 dark:border-indigo-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                            New Users (Today / 30d)
                          </p>
                          <p className="mt-0.5 text-xl font-black text-slate-900 dark:text-white">
                            {ga4.today.newUsers}{" "}
                            <span className="text-sm font-bold text-slate-400">
                              / {ga4.last30d.newUsers}
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Total events (30d): {ga4.last30d.eventCount}
                          </p>
                        </div>

                        <div className="rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-900/40 dark:bg-slate-900">
                          <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                            Avg Screen Time
                          </p>
                          <p className="mt-0.5 text-xl font-black text-slate-900 dark:text-white">
                            {ga4.last30d.activeUsers > 0
                              ? `${(ga4.last30d.engagementSec / ga4.last30d.activeUsers / 60).toFixed(1)}m`
                              : "0m"}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Total: {Math.round(ga4.last30d.engagementSec / 60)} min (30d)
                          </p>
                        </div>
                      </div>

                      {ga4.dailyTrend.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                          <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            Daily Active Users (Firebase Trend)
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {ga4.dailyTrend.map((d) => (
                              <div
                                key={d.date}
                                className="rounded-md bg-orange-50 px-2.5 py-1.5 text-center dark:bg-orange-950/30"
                              >
                                <p className="text-[10px] font-bold text-slate-500">
                                  {d.date.slice(5)}
                                </p>
                                <p className="text-xs font-black text-slate-900 dark:text-white">
                                  {d.activeUsers} act · {d.newUsers} new
                                </p>
                                <p className="text-[9px] text-slate-400">{d.sessions} sess</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                            Top Screens (30d)
                          </p>
                          <div className="mt-2 space-y-1 text-xs">
                            {ga4.byScreen.slice(0, 8).map((s) => (
                              <div
                                key={s.screen}
                                className="flex items-center justify-between rounded bg-slate-50 px-2 py-1 dark:bg-slate-800/50"
                              >
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {s.screen}
                                </span>
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  {s.views} views · {s.activeUsers}u ·{" "}
                                  {(s.engagementSec / 60).toFixed(1)}m
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                            Top App Events (30d)
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {ga4.byEvent.slice(0, 14).map((e) => (
                              <span
                                key={e.event}
                                className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                                  e.event === "app_remove"
                                    ? "bg-rose-100 text-rose-700"
                                    : e.event === "ad_reward"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                }`}
                              >
                                {e.event}: {e.count} ({e.activeUsers}u)
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                            Top Cities (30d)
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {ga4.byCity.map((c) => (
                              <span
                                key={`${c.city}-${c.region}`}
                                className="rounded-md bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                              >
                                {c.city}: {c.activeUsers}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                            Versions &amp; Devices (30d)
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {ga4.byVersion.map((v) => (
                              <span
                                key={v.version}
                                className="rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700"
                              >
                                v{v.version}: {v.activeUsers} ({v.newUsers} new)
                              </span>
                            ))}
                            {ga4.byDevice.map((d) => (
                              <span
                                key={d.model}
                                className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700"
                              >
                                {d.model}: {d.activeUsers}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <p className="text-right text-[10px] text-slate-400">
                        Synced from GA4 at {new Date(ga4.fetchedAt).toLocaleString()} (60s cache)
                      </p>
                    </div>
                  )}
                </div>

                {/* Recent Question Error Reports */}
                <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Latest Flagged Question Reports
                    </p>
                    <Link
                      href="/admin/reports"
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Open All Reports ›
                    </Link>
                  </div>
                  <div className="mt-2 space-y-2">
                    {(telemetry?.recentReports || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No question reports found.</p>
                    ) : (
                      telemetry!.recentReports!.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50"
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Q#{r.question_id} · {r.reason}
                          </span>
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            {r.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* User Suggestions & Feedback Inbox */}
                <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        User Suggestions &amp; Feedback ({suggestions.length})
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Submitted directly from the mobile app Account screen ({suggestions.filter((s) => s.status === "new").length} new).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchSuggestions()}
                      disabled={loadingSuggestions}
                      className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${loadingSuggestions ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {suggestions.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No user suggestions yet. Entries from the app feedback form will appear here.
                      </p>
                    ) : (
                      suggestions.slice(0, 30).map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200">
                                {s.category}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  s.status === "resolved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : s.status === "reviewed"
                                    ? "bg-sky-100 text-sky-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {s.status}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-slate-100">
                                {s.email}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500">
                              v{s.appVersion} · {s.examSlug} · {new Date(s.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                            {s.description}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {s.status !== "reviewed" && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateSuggestionStatus(s.id, "reviewed")}
                                className="rounded-md bg-sky-100 px-2 py-1 text-[10px] font-bold text-sky-800 hover:bg-sky-200"
                              >
                                Mark Reviewed
                              </button>
                            )}
                            {s.status !== "resolved" && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateSuggestionStatus(s.id, "resolved")}
                                className="rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                              >
                                Mark Resolved
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteSuggestion(s.id)}
                              className="rounded-md bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-200"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: VERSION & FORCE UPDATE */}
          {activeTab === "version" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                App Version &amp; Remote Update
              </h2>
              <p className="text-xs text-slate-500">
                Notify or force students to download the latest APK when critical native releases drop.
              </p>

              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Latest Version
                    </label>
                    <input
                      type="text"
                      value={config.version.latestVersion}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          version: { ...config.version, latestVersion: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Minimum Required Version
                    </label>
                    <input
                      type="text"
                      value={config.version.minRequiredVersion}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          version: { ...config.version, minRequiredVersion: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-amber-50 p-4 dark:bg-amber-950/40">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Force Update Popup
                    </p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      If active, students with older versions must update before continuing.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.version.forceUpdate}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          version: { ...config.version, forceUpdate: e.target.checked },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-amber-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Download APK Direct URL
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Direct HTTPS .apk link (e.g. CDN / GitHub Release .apk) downloads inside the app and launches Android&apos;s update installer directly. Web URLs open in browser as fallback.
                  </p>
                  <input
                    type="text"
                    value={config.version.downloadUrl}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        version: { ...config.version, downloadUrl: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-slate-500">Quick Fill:</span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          version: {
                            ...config.version,
                            downloadUrl: "https://doc.ssczone.com/apk/SSCZone.apk",
                          },
                        })
                      }
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      Direct R2 CDN APK
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          version: {
                            ...config.version,
                            downloadUrl: "https://ssczone.com/api/download-apk",
                          },
                        })
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      ssczone.com/api/download-apk
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          version: {
                            ...config.version,
                            downloadUrl: "https://ssczone.com/download-app",
                          },
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      Web Landing (/download-app)
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Google Play Store Listing URL (For Play Store Builds)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Play Store app builds use this listing URL for update prompts (never APK sideload).
                  </p>
                  <input
                    type="text"
                    value={
                      config.version.playStoreUrl ||
                      "https://play.google.com/store/apps/details?id=com.ssczone.app"
                    }
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        version: { ...config.version, playStoreUrl: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Release Notes
                  </label>
                  <textarea
                    rows={2}
                    value={config.version.releaseNotes}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        version: { ...config.version, releaseNotes: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {/* Support Contact, Legal & Community Links (#3b) */}
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Support Email, Legal &amp; Community Links
                      </h3>
                      <p className="text-xs text-slate-500">
                        Update support email, domain links, Telegram or YouTube live inside Account tab.
                      </p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.appLinks.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            appLinks: { ...config.appLinks, enabled: e.target.checked },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { key: "supportEmail", label: "Support Email", placeholder: "support@ssczone.com" },
                      { key: "websiteBaseUrl", label: "Website Base URL", placeholder: "https://ssczone.com" },
                      { key: "privacyUrl", label: "Privacy Policy URL", placeholder: "https://ssczone.com/privacy" },
                      { key: "termsUrl", label: "Terms URL", placeholder: "https://ssczone.com/terms" },
                      { key: "deleteAccountUrl", label: "Delete Account URL", placeholder: "https://ssczone.com/delete-account" },
                      { key: "telegramUrl", label: "Telegram Community URL (Optional)", placeholder: "https://t.me/..." },
                      { key: "youtubeUrl", label: "YouTube Channel URL (Optional)", placeholder: "https://youtube.com/@..." },
                    ].map((field) => (
                      <div key={field.key}>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                          {field.label}
                        </label>
                        <input
                          type="text"
                          placeholder={field.placeholder}
                          value={(config.appLinks as any)[field.key] || ""}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              appLinks: { ...config.appLinks, [field.key]: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* App Share Controls (Account, Home Header & Result Screen) */}
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Share2 className="h-4 w-4 text-indigo-600" />
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          App Share &amp; Invite Controls
                        </h3>
                        <p className="text-xs text-slate-500">
                          Manage native Android Share buttons &amp; invite text across screens without rebuilding.
                        </p>
                      </div>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.shareApp.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shareApp: { ...config.shareApp, enabled: e.target.checked },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-3">
                    {[
                      { key: "showInAccount", label: "Show in Account Tab" },
                      { key: "showInHomeHeader", label: "Show Icon in Home Header" },
                      { key: "showInResult", label: "Show Share Score in Result" },
                    ].map((pl) => (
                      <label
                        key={pl.key}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean((config.shareApp as any)[pl.key])}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              shareApp: { ...config.shareApp, [pl.key]: e.target.checked },
                            })
                          }
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        {pl.label}
                      </label>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Share Dialog Title
                      </label>
                      <input
                        type="text"
                        value={config.shareApp.shareTitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shareApp: { ...config.shareApp, shareTitle: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Share App Link (Play Store URL)
                      </label>
                      <input
                        type="text"
                        value={config.shareApp.shareUrl}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shareApp: { ...config.shareApp, shareUrl: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Share Invite Message
                      </label>
                      <input
                        type="text"
                        value={config.shareApp.shareMessage}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            shareApp: { ...config.shareApp, shareMessage: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Our Other Apps & Bluemark Developer Page (Account Tab) */}
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LayoutGrid className="h-4 w-4 text-sky-600" />
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Our Other Apps (Bluemark Developer Store &amp; Featured Apps)
                        </h3>
                        <p className="text-xs text-slate-500">
                          Shown cleanly inside Account tab. Links to your Play Store developer portfolio &amp; any custom apps you add.
                        </p>
                      </div>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.moreApps.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, enabled: e.target.checked },
                          })
                        }
                        className="peer sr-only"
                      />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-sky-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={config.moreApps.showDeveloperRow}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, showDeveloperRow: e.target.checked },
                          })
                        }
                        className="h-3.5 w-3.5 accent-sky-600"
                      />
                      Show Bluemark Developer Store Row
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          moreApps: {
                            ...config.moreApps,
                            items: [
                              ...config.moreApps.items,
                              {
                                id: `app_${Date.now()}`,
                                title: "",
                                subtitle: "",
                                badge: "NEW",
                                url: "https://play.google.com/store/apps/details?id=",
                                active: true,
                              },
                            ],
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Individual App
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Account Section Heading
                      </label>
                      <input
                        type="text"
                        value={config.moreApps.sectionTitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, sectionTitle: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Developer Row Badge
                      </label>
                      <input
                        type="text"
                        value={config.moreApps.developerBadge}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, developerBadge: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Developer Row Title
                      </label>
                      <input
                        type="text"
                        value={config.moreApps.developerTitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, developerTitle: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Play Store Developer Page URL
                      </label>
                      <input
                        type="text"
                        value={config.moreApps.developerUrl}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, developerUrl: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Developer Row Subtitle
                      </label>
                      <input
                        type="text"
                        value={config.moreApps.developerSubtitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            moreApps: { ...config.moreApps, developerSubtitle: e.target.value },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  {config.moreApps.items.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      {config.moreApps.items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/40"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                              Featured App #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={item.active}
                                  onChange={(e) => {
                                    const next = [...config.moreApps.items];
                                    next[idx] = { ...next[idx], active: e.target.checked };
                                    setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                                  }}
                                  className="h-3.5 w-3.5 accent-emerald-600"
                                />
                                Active
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = config.moreApps.items.filter((_, i) => i !== idx);
                                  setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                                }}
                                className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="App Name (e.g. SmartCaller)"
                              value={item.title}
                              onChange={(e) => {
                                const next = [...config.moreApps.items];
                                next[idx] = { ...next[idx], title: e.target.value };
                                setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                              }}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              type="text"
                              placeholder="Badge (e.g. NEW / UTILITY)"
                              value={item.badge || ""}
                              onChange={(e) => {
                                const next = [...config.moreApps.items];
                                next[idx] = { ...next[idx], badge: e.target.value };
                                setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                              }}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              type="text"
                              placeholder="Short Tagline"
                              value={item.subtitle}
                              onChange={(e) => {
                                const next = [...config.moreApps.items];
                                next[idx] = { ...next[idx], subtitle: e.target.value };
                                setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                              }}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              type="text"
                              placeholder="https://play.google.com/store/apps/details?id=..."
                              value={item.url}
                              onChange={(e) => {
                                const next = [...config.moreApps.items];
                                next[idx] = { ...next[idx], url: e.target.value };
                                setConfig({ ...config, moreApps: { ...config.moreApps, items: next } });
                              }}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Push Client Settings */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Enable Mobile FCM Push Registration ({config.pushNotifications.projectId})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Prompts Android 13+ permission once after onboarding and subscribes to topic updates.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={config.pushNotifications.enabled}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          pushNotifications: {
                            ...config.pushNotifications,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full dark:bg-slate-700" />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Phone Mockup Preview (1 col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-white">
              Live Phone Preview
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">Real-time simulation</span>
          </div>

          <div className="relative mx-auto flex h-[590px] w-full max-w-[300px] flex-col overflow-hidden rounded-[36px] border-[6px] border-slate-800 bg-slate-950 shadow-2xl">
            <div className="absolute left-1/2 top-2 z-30 h-4 w-24 -translate-x-1/2 rounded-full bg-slate-800" />

            <div className="relative flex-1 overflow-y-auto bg-slate-50 p-3 pt-8 text-slate-900">
              {config.features.maintenanceMode ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-slate-900 p-4 text-center text-white">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
                    <ShieldAlert className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-black">Scheduled Maintenance</p>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-slate-300">
                    {config.features.maintenanceMessage ||
                      "SSCZone servers are briefly undergoing maintenance."}
                  </p>
                  <div className="mt-4 w-full rounded-xl bg-indigo-600 py-2 text-[10px] font-bold text-white">
                    Check Status Again
                  </div>
                </div>
              ) : (
                <>
                  {config.tickerText && (
                    <div className="mb-2 rounded-lg bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                      {config.tickerText}
                    </div>
                  )}

                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] font-bold text-slate-400">My Exam</p>
                      <p className="text-xs font-black text-slate-900">SSC CGL ▾</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {config.shareApp.enabled && config.shareApp.showInHomeHeader && (
                        <span className="rounded-full bg-indigo-100 p-1 text-[9px]" title="Share App Icon">📤</span>
                      )}
                      <span className="rounded-full bg-blue-100 p-1 text-[9px]">🔔</span>
                    </div>
                  </div>

                  {/* Preview [B] Exam Countdown ONLY if enabled */}
                  {config.countdown.enabled && (
                    <div className="mb-2.5 flex items-center justify-between rounded-xl bg-indigo-600 px-3 py-2 text-white shadow-sm">
                      <div>
                        <p className="text-[8px] font-bold text-indigo-200">
                          {config.countdown.badge || "COUNTDOWN"}
                        </p>
                        <p className="text-[10px] font-black">{config.countdown.title}</p>
                      </div>
                      <span className="rounded-lg bg-white/20 px-2 py-1 text-[10px] font-black">
                        {daysRemaining !== null
                          ? daysRemaining >= 0
                            ? `${daysRemaining}d left`
                            : "Live Now"
                          : config.countdown.targetDate}
                      </span>
                    </div>
                  )}

                  {/* Preview [C] Home Carousel ONLY if enabled */}
                  {config.homeLayout.enabled &&
                    config.homeLayout.showHomeBanners &&
                    config.homeBanners[0] && (
                      <div className="mb-3 rounded-xl bg-gradient-to-r from-blue-900 to-indigo-800 p-3 text-white shadow-md">
                        <span className="rounded-full bg-blue-400/30 px-1.5 py-0.5 text-[8px] font-black">
                          {config.homeBanners[0].badge}
                        </span>
                        <p className="mt-1 text-[11px] font-black">
                          {config.homeBanners[0].title}
                        </p>
                        <p className="text-[9px] text-blue-200">
                          {config.homeBanners[0].subtitle}
                        </p>
                      </div>
                    )}

                  {/* Preview [C+] Custom Study Modules ONLY if enabled */}
                  {config.customStudyModules.enabled &&
                    config.customStudyModules.items.some((m) => m.visible !== false) && (
                      <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2">
                        <p className="mb-1.5 text-[8px] font-black uppercase tracking-wider text-emerald-700">
                          + Custom Study Modules
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {config.customStudyModules.items
                            .filter((m) => m.visible !== false)
                            .map((m) => (
                              <div
                                key={m.id}
                                className={`rounded-lg bg-white p-1.5 shadow-sm ${
                                  m.layout === "wide"
                                    ? "col-span-2 flex items-center justify-between"
                                    : ""
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-[9px] font-black text-slate-900">
                                    {m.title || "Custom Tab"}
                                  </p>
                                  <p className="truncate text-[7px] text-slate-500">
                                    {m.subtitle || m.actionType}
                                  </p>
                                </div>
                                <span className="mt-0.5 inline-block text-[7px] font-extrabold uppercase text-blue-600">
                                  {m.tag || "NEW"}
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                  {/* Preview [G] Promo Card ONLY if enabled */}
                  {config.adsControl.enabled && config.adsControl.showInHome && (
                    <div className="mb-3 rounded-xl border border-indigo-200 bg-indigo-50 p-2.5">
                      <span className="text-[8px] font-extrabold text-indigo-700">
                        {config.adsControl.customPromo.badge}
                      </span>
                      <p className="text-[10px] font-black text-slate-900">
                        {config.adsControl.customPromo.title}
                      </p>
                      <p className="text-[9px] text-slate-600">
                        {config.adsControl.customPromo.ctaText}
                      </p>
                    </div>
                  )}

                  {activeTab === "version" && (
                    <div className="mt-2 rounded-2xl border border-indigo-200 bg-white p-3 shadow-lg">
                      <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[8px] font-black text-emerald-700">
                        {config.version.forceUpdate ? "REQUIRED UPDATE" : "NEW UPDATE AVAILABLE"}
                      </span>
                      <p className="mt-1 text-xs font-bold text-slate-900">
                        Update SSCZone App (v{config.version.latestVersion})
                      </p>
                      <p className="mt-0.5 line-clamp-3 text-[9px] text-slate-600">
                        {config.version.releaseNotes || "Latest improvements ready."}
                      </p>
                      <div className="mt-2.5 rounded-lg bg-indigo-600 py-1.5 text-center text-[10px] font-bold text-white">
                        Download &amp; Update Now
                      </div>
                    </div>
                  )}

                  {activeTab !== "version" && config.announcement.enabled && (
                    <div className="mt-2 rounded-2xl border border-blue-200 bg-white p-3 shadow-lg">
                      <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[8px] font-black text-rose-600">
                        {config.announcement.badge}
                      </span>
                      <p className="mt-1 text-xs font-bold text-slate-900">
                        {config.announcement.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[9px] text-slate-600">
                        {config.announcement.message}
                      </p>
                      <div className="mt-2.5 rounded-lg bg-blue-600 py-1.5 text-center text-[10px] font-bold text-white">
                        {config.announcement.buttonText}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-around border-t border-slate-200 bg-white py-2 text-[8px] font-bold text-slate-500">
              <span className="font-black text-blue-600">🏠 Home</span>
              <span>📄 Papers</span>
              <span>⚡ Quiz</span>
              <span>📊 Syllabus</span>
              <span>👤 Account</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
