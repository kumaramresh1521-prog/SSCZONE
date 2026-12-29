export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  gradient: string[];
  actionType: string;
}

export interface CountdownConfig {
  enabled: boolean;
  examSlug: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  badge: string;
  actionType: string;
}

export interface AdminNotificationItem {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  badge?: string;
  group: "Today" | "Earlier";
  unread?: boolean;
  actionType:
    | "papers"
    | "daily_quiz"
    | "syllabus"
    | "notes"
    | "question_bank"
    | "speed_test"
    | "saved_vault"
    | "progress"
    | "url";
  actionUrl?: string;
  active: boolean;
  createdAt?: string;
}

export interface NotificationsFeedConfig {
  enabled: boolean;
  screenTitle: string;
  screenSubtitle: string;
  todayHeading: string;
  earlierHeading: string;
  showBroadcastItem: boolean;
  showDailyQuizItem: boolean;
  showStreakItem: boolean;
  showLatestPapers: boolean;
  latestPapersLimit: number;
  items: AdminNotificationItem[];
}

export type HomeSectionId =
  | "home_banners"
  | "top_quick_grid"
  | "continue"
  | "today"
  | "week"
  | "study_modules"
  | "pyq_years"
  | "ncert_grid";

export type QuickGridColorPreset =
  | "amber"
  | "sky"
  | "teal"
  | "indigo"
  | "emerald"
  | "rose"
  | "violet";

export type QuickGridActionType =
  | "daily_quiz"
  | "current_affairs"
  | "ca_quiz"
  | "vocab"
  | "notes"
  | "papers"
  | "speed_test"
  | "question_bank"
  | "syllabus"
  | "tools"
  | "ncert_books"
  | "ncert_mcqs"
  | "url";

export interface QuickGridTile {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon: string;
  colorPreset: QuickGridColorPreset;
  actionType: QuickGridActionType;
  actionTarget?: string;
  visible: boolean;
}

export interface QuickGridConfig {
  enabled: boolean;
  title: string;
  columns: 2 | 3;
  items: QuickGridTile[];
}

export interface HomeSectionConfig {
  id: HomeSectionId;
  title: string;
  visible: boolean;
}

export interface HomeLayoutConfig {
  enabled: boolean;
  showHomeBanners: boolean;
  featuredPaperId: number;
  sections: HomeSectionConfig[];
  moduleBadges: {
    papers?: string;
    syllabus?: string;
    notes?: string;
    questionBank?: string;
    dailyQuiz?: string;
    speedTest?: string;
  };
}

export interface ToolSwitchesConfig {
  enabled: boolean; // master gate; while false, app behavior stays unchanged
  speedTestEnabled: boolean;
  questionBankEnabled: boolean;
  offlineDownloadEnabled: boolean;
  aiTranslationEnabled: boolean;
}

export interface RemoteSyllabusAddedChapter {
  id: string;
  subjectId: "quant" | "reasoning" | "english" | "ga" | "computer";
  category: string;
  name: string;
  hindi_name: string;
  high_weightage?: boolean;
  expected_questions?: string;
  notes_slug?: string;
  default_tips?: string;
}

export interface ExamSyllabusOverride {
  hiddenChapterIds: string[];
  highWeightageIds: string[];
  addedChapters: RemoteSyllabusAddedChapter[];
}

export interface SyllabusSyncConfig {
  enabled: boolean;
  overrides: Record<string, ExamSyllabusOverride>;
}

export interface TelemetryConfig {
  enabled: boolean; // while false, mobile app sends 0 heartbeat pings
}

export interface AdMobRemoteConfig {
  enabled: boolean;
  useTestAds: boolean;
  publisherId: string;
  bannerEnabled: boolean;
  nativeEnabled: boolean;
  nativeInterval: number;
  resultRectEnabled: boolean;
  interstitialEnabled: boolean;
  interstitialCooldownMinutes: number;
  newUserGraceMinutes: number;
  rewardedEnabled: boolean;
  rewardPassMinutes: number;
  speedTestResultEnabled: boolean;
  questionBankFinishEnabled: boolean;
  trackerBannerEnabled: boolean;
  trackerDelayMinutes: number;
  appOpenEnabled: boolean;
  appOpenCooldownHours: number;
  appOpenDelayHours: number;
  appOpenMaxPerDay: number;
  bannerUnitId: string;
  nativeUnitId: string;
  nativeAdvancedUnitId?: string;
  rectUnitId: string;
  interstitialUnitId: string;
  rewardedUnitId: string;
  appOpenUnitId: string;
  noteRectEnabled?: boolean;
  resultReviewAdsEnabled?: boolean;
  resultReviewInterval?: number;
  resultReviewMaxAds?: number;
  caInlineAdEnabled?: boolean;
  caInlineAdEvery?: number;
  noteOfflineRewardedEnabled?: boolean;
  sessionInterstitialEnabled?: boolean;
  sessionInterstitialMinutes?: number;
  pdfExitInterstitialEnabled?: boolean;
  pdfExitCountThreshold?: number;
  pdfOpenInterstitialEnabled?: boolean;
  pdfOpenCountThreshold?: number;
  pdfInterstitialCooldownSeconds?: number;
}

export interface AdsControlConfig {
  enabled: boolean; // master gate; while false, 0 ads/promos appear on mobile
  syncFromWebAds: boolean;
  showInHome: boolean;
  showInQuestionBank: boolean;
  showAfterResult: boolean;
  inlineInterval: number;
  customPromo: {
    badge: string;
    title: string;
    subtitle: string;
    ctaText: string;
    targetUrl: string;
  };
  admob?: AdMobRemoteConfig;
}

export interface PackagesControlConfig {
  enabled: boolean; // master gate; while false, all unlocked as before
  paywallMode: "banner_only" | "lock_premium_papers";
  freePapersLimit: number;
  upgradeTitle: string;
  upgradeSubtitle: string;
  upgradeUrl: string;
}

export type ExamTimerMode = "composite" | "sectional";

export interface ExamTimerRule {
  defaultTimerMode: ExamTimerMode;
  allowStudentSwitch: boolean;
  sectionMinutes: number;
  compositeMinutes?: number;
}

export interface ExamTimerPolicyConfig {
  enabled: boolean;
  defaultRule: ExamTimerRule;
  byExam: Record<string, ExamTimerRule>;
}

export interface ExamMarkingRule {
  positiveMarks: number;
  negativeMarks: number;
}

export interface ExamMarkingPolicyConfig {
  enabled: boolean;
  defaultRule: ExamMarkingRule;
  byExam: Record<string, ExamMarkingRule>;
}

export interface FocusTimerPresetItem {
  id: string;
  labelEn: string;
  labelHi: string;
  minutes: number;
  mode: "focus" | "break";
}

export interface FocusTimerConfig {
  enabled: boolean;
  defaultDailyGoalMinutes: number;
  presets: FocusTimerPresetItem[];
}

export interface AppLinksConfig {
  enabled: boolean;
  supportEmail: string;
  websiteBaseUrl: string;
  privacyUrl: string;
  termsUrl: string;
  deleteAccountUrl: string;
  telegramUrl: string;
  youtubeUrl: string;
}

export interface ShareAppConfig {
  enabled: boolean;
  shareTitle: string;
  shareMessage: string;
  shareUrl: string;
  showInAccount: boolean;
  showInHomeHeader: boolean;
  showInResult: boolean;
}

export interface MoreAppsItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  url: string;
  active: boolean;
}

export interface MoreAppsConfig {
  enabled: boolean;
  sectionTitle: string;
  developerTitle: string;
  developerSubtitle: string;
  developerBadge: string;
  developerUrl: string;
  showDeveloperRow: boolean;
  items: MoreAppsItem[];
}

export interface PushNotificationConfig {
  enabled: boolean;
  projectId: string;
  defaultChannelName: string;
  askPermissionAfterOnboarding: boolean;
}

export type CustomStudyModuleColor =
  | "green"
  | "blue"
  | "purple"
  | "orange"
  | "teal"
  | "yellow"
  | "pink";

export type CustomStudyModuleIcon =
  | "book"
  | "zap"
  | "target"
  | "file"
  | "clock"
  | "bookmark"
  | "globe";

export type CustomStudyModuleActionType =
  | "papers"
  | "syllabus"
  | "notes"
  | "question_bank"
  | "daily_quiz"
  | "speed_test"
  | "current_affairs"
  | "saved_vault"
  | "progress"
  | "cbt_subject"
  | "note_web"
  | "tools"
  | "focus_timer"
  | "url"
  | "external_url";

export type CustomStudyModulePlacement =
  | "before_built_in"
  | "before_analytics"
  | "after_built_in";

export interface CustomStudyModuleItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  icon: CustomStudyModuleIcon;
  color: CustomStudyModuleColor;
  layout: "half" | "wide";
  actionType: CustomStudyModuleActionType;
  actionTarget?: string;
  placement?: CustomStudyModulePlacement;
  visible: boolean;
}

export interface CommunityBannerConfig {
  enabled: boolean;
  badge?: string;
  title: string;
  subtitle: string;
  buttonLabel: string;
  url: string;
  theme: "blue" | "emerald" | "rose" | "indigo";
}

export interface HomeHeaderControlConfig {
  showTicker: boolean;
  tickerActionType:
    | "none"
    | "papers"
    | "vocab"
    | "current_affairs"
    | "daily_quiz"
    | "url"
    | "external_url";
  tickerActionTarget?: string;
  searchPlaceholderEn?: string;
  searchPlaceholderHi?: string;
}

export interface AccountRowsControlConfig {
  showRateUs: boolean;
  showShareApp: boolean;
  showSendSuggestion: boolean;
  showOtherApps: boolean;
}

export interface CustomStudyModulesConfig {
  enabled: boolean; // master gate; while false, mobile Study Modules stays unchanged
  items: CustomStudyModuleItem[];
}

export type BuiltInStudyModuleId =
  | "papers"
  | "syllabus"
  | "notes"
  | "questionBank"
  | "dailyQuiz"
  | "speedTest"
  | "focusTimer"
  | "toolsHub"
  | "analytics";

export interface BuiltInStudyModuleConfig {
  id: BuiltInStudyModuleId;
  title: string;
  subtitle: string;
  badge?: string; // optional override; blank keeps dynamic live count/label
  color: CustomStudyModuleColor;
  visible: boolean;
  fullWidth?: boolean;
}

export interface StudyModulesControlConfig {
  enabled: boolean; // master gate; while false, app keeps default built-in order & labels
  sectionSubtitle: string;
  items: BuiltInStudyModuleConfig[];
}

export const DEFAULT_BUILTIN_STUDY_MODULES: BuiltInStudyModuleConfig[] = [
  { id: "papers", title: "PYQ Papers", subtitle: "Shift papers, CBT test & study mode", badge: "", color: "green", visible: true, fullWidth: false },
  { id: "syllabus", title: "Syllabus Tracker", subtitle: "Theory, 50+ PYQs, confidence & chapter practice", badge: "", color: "blue", visible: true, fullWidth: false },
  { id: "notes", title: "Notes & PDFs", subtitle: "Chapter theory, formulas & downloads", badge: "", color: "purple", visible: true, fullWidth: false },
  { id: "questionBank", title: "Question Bank", subtitle: "Topic-wise PYQs with detailed solutions", badge: "TOPIC-WISE", color: "orange", visible: true, fullWidth: false },
  { id: "dailyQuiz", title: "Daily Quiz", subtitle: "Fresh SSC CGL shift questions every day", badge: "LIVE DAILY QUIZ", color: "teal", visible: true, fullWidth: false },
  { id: "speedTest", title: "Speed Test", subtitle: "Targeted subject tests & timed challenges", badge: "LIVE SPEED TEST", color: "yellow", visible: true, fullWidth: false },
  { id: "focusTimer", title: "Focus Timer", subtitle: "Pomodoro blocks & daily target log", badge: "STUDY TIMER", color: "green", visible: true, fullWidth: false },
  { id: "toolsHub", title: "Candidate Tools", subtitle: "Rank predictor, photo resizer & typing link", badge: "IN-APP WEB", color: "blue", visible: true, fullWidth: false },
  { id: "analytics", title: "My Analytics", subtitle: "Subject accuracy, history & saved bookmarks", badge: "", color: "pink", visible: true, fullWidth: true },
];

export interface MobileAppConfig {
  announcement: {
    enabled: boolean;
    id: string;
    badge: string;
    title: string;
    message: string;
    imageUrl?: string;
    buttonText: string;
    actionType: string;
    actionTarget?: string;
  };
  version: {
    latestVersion: string;
    minRequiredVersion: string;
    forceUpdate: boolean;
    downloadUrl: string;
    playStoreUrl?: string;
    releaseNotes: string;
  };
  homeBanners: BannerItem[];
  tickerText: string;
  features: {
    dailyQuizEnabled: boolean;
    syllabusTrackerEnabled: boolean;
    papersEnabled: boolean;
    notesEnabled: boolean;
    maintenanceMode: boolean;
    maintenanceMessage: string;
  };
  featuredPaperId: number;
  countdown: CountdownConfig;
  notificationsFeed: NotificationsFeedConfig;
  homeLayout: HomeLayoutConfig;
  topQuickGrid: QuickGridConfig;
  ncertQuickGrid: QuickGridConfig;
  studyModulesControl: StudyModulesControlConfig;
  customStudyModules: CustomStudyModulesConfig;
  communityBanner: CommunityBannerConfig;
  homeHeaderControl: HomeHeaderControlConfig;
  accountRowsControl: AccountRowsControlConfig;
  toolSwitches: ToolSwitchesConfig;
  syllabusSync: SyllabusSyncConfig;
  telemetry: TelemetryConfig;
  adsControl: AdsControlConfig;
  packagesControl: PackagesControlConfig;
  examTimerPolicy: ExamTimerPolicyConfig;
  examMarkingPolicy: ExamMarkingPolicyConfig;
  focusTimerConfig: FocusTimerConfig;
  appLinks: AppLinksConfig;
  shareApp: ShareAppConfig;
  moreApps: MoreAppsConfig;
  pushNotifications: PushNotificationConfig;
  badgesControl: {
    showLatestPaperYearBadge: boolean;
    latestPaperBadgeText: string;
  };
  updatedAt?: string;
}

export const DEFAULT_TOP_QUICK_GRID: QuickGridConfig = {
  enabled: true,
  title: "Quick Practice",
  columns: 3,
  items: [
    {
      id: "qg_daily_quiz",
      title: "Daily\nQuiz",
      subtitle: "Fresh tests",
      icon: "calendar",
      colorPreset: "amber",
      actionType: "daily_quiz",
      visible: true,
    },
    {
      id: "qg_current_affairs",
      title: "Current\nAffairs",
      subtitle: "Inshorts style",
      badge: "NEW",
      icon: "newspaper",
      colorPreset: "sky",
      actionType: "current_affairs",
      visible: true,
    },
    {
      id: "qg_ca_quiz",
      title: "CA\nQuiz",
      subtitle: "Daily MCQ",
      icon: "help-circle",
      colorPreset: "teal",
      actionType: "ca_quiz",
      visible: true,
    },
    {
      id: "qg_vocab",
      title: "Daily\nVocab",
      subtitle: "Idioms & OWS",
      badge: "NEW",
      icon: "languages",
      colorPreset: "violet",
      actionType: "vocab",
      visible: true,
    },
    {
      id: "qg_notes",
      title: "Important\nNotes",
      subtitle: "Formula & PDF",
      icon: "book-open",
      colorPreset: "indigo",
      actionType: "notes",
      visible: true,
    },
    {
      id: "qg_speed_test",
      title: "Speed\nTest",
      subtitle: "Timed test",
      icon: "zap",
      colorPreset: "emerald",
      actionType: "speed_test",
      visible: true,
    },
  ],
};

export const DEFAULT_NCERT_QUICK_GRID: QuickGridConfig = {
  enabled: true,
  title: "NCERT Corner",
  columns: 2,
  items: [
    {
      id: "nc_books",
      title: "NCERT\nBooks",
      subtitle: "Class 6–12 PDFs",
      badge: "NEW",
      icon: "book",
      colorPreset: "sky",
      actionType: "ncert_books",
      actionTarget: "https://ssczone.com/ncert?embed=app&tab=books",
      visible: true,
    },
    {
      id: "nc_mcqs",
      title: "NCERT\nMCQs",
      subtitle: "Chapter practice",
      icon: "check-square",
      colorPreset: "emerald",
      actionType: "ncert_mcqs",
      actionTarget: "https://ssczone.com/ncert?embed=app&tab=mcqs",
      visible: true,
    },
  ],
};

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { id: "home_banners", title: "Carousel Banners", visible: true },
  { id: "top_quick_grid", title: "Top Quick Grid (Daily Quiz, CA, Vocab, Notes)", visible: true },
  { id: "week", title: "This week", visible: true },
  { id: "study_modules", title: "Study Modules", visible: true },
  { id: "pyq_years", title: "PYQ by Year", visible: true },
  { id: "ncert_grid", title: "NCERT Corner Grid", visible: true },
  { id: "continue", title: "Continue where you left off", visible: false },
  { id: "today", title: "Today's Activity", visible: false },
];

export const DEFAULT_MOBILE_APP_CONFIG: MobileAppConfig = {
  announcement: {
    enabled: false,
    id: "ann_default",
    badge: "🚨 SSC CGL 2026",
    title: "Daily Free Quizzes & PYQs Live!",
    message: "Practice with 125 real previous year papers and interactive syllabus tracker.",
    buttonText: "Solve Free Quiz →",
    actionType: "daily_quiz",
  },
  version: {
    latestVersion: "1.2.33",
    minRequiredVersion: "1.2.0",
    forceUpdate: false,
    downloadUrl: "https://doc.ssczone.com/apk/SSCZone.apk",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.ssczone.app",
    releaseNotes: "SSCZone v1.2.33: Global Search across A–Z Dictionary, Daily Vocab, PYQ Papers, Questions, Grammar Guides & Notes, upgraded Editorial RC Daily Vocab Quizzes, and flexible Study Modules layout.",
  },
  homeBanners: [],
  tickerText: "🎯 SSC CGL 2026 Mock Tests & 125 Shift Papers with Detailed Solutions are Live!",
  features: {
    dailyQuizEnabled: true,
    syllabusTrackerEnabled: true,
    papersEnabled: true,
    notesEnabled: true,
    maintenanceMode: false,
    maintenanceMessage:
      "SSCZone servers are briefly under scheduled maintenance. Please check back shortly.",
  },
  featuredPaperId: 0,
  countdown: {
    enabled: false,
    examSlug: "all",
    title: "SSC CGL Tier-1 Countdown",
    targetDate: "2026-09-15",
    badge: "EXAM ALERT",
    actionType: "papers",
  },
  notificationsFeed: {
    enabled: false,
    screenTitle: "Updates & Activity",
    screenSubtitle: "",
    todayHeading: "Live Today",
    earlierHeading: "Latest Shift Papers",
    showBroadcastItem: true,
    showDailyQuizItem: true,
    showStreakItem: true,
    showLatestPapers: true,
    latestPapersLimit: 3,
    items: [],
  },
  homeLayout: {
    enabled: false,
    showHomeBanners: false,
    featuredPaperId: 0,
    sections: DEFAULT_HOME_SECTIONS,
    moduleBadges: {},
  },
  topQuickGrid: DEFAULT_TOP_QUICK_GRID,
  ncertQuickGrid: DEFAULT_NCERT_QUICK_GRID,
  studyModulesControl: {
    enabled: false,
    sectionSubtitle: "Live sync with SSCZone",
    items: DEFAULT_BUILTIN_STUDY_MODULES,
  },
  customStudyModules: {
    enabled: false,
    items: [],
  },
  communityBanner: {
    enabled: false,
    badge: "COMMUNITY",
    title: "Join SSCZone Telegram Channel",
    subtitle: "Daily quizzes, notes PDFs & instant SSC exam alerts.",
    buttonLabel: "Join Now",
    url: "",
    theme: "blue",
  },
  homeHeaderControl: {
    showTicker: true,
    tickerActionType: "none",
    tickerActionTarget: "",
    searchPlaceholderEn: "Search words, dictionary, papers, Qs, notes, CA…",
    searchPlaceholderHi: "शब्द, पेपर, प्रश्न, नोट्स, करंट अफेयर्स खोजें…",
  },
  accountRowsControl: {
    showRateUs: true,
    showShareApp: true,
    showSendSuggestion: true,
    showOtherApps: true,
  },
  toolSwitches: {
    enabled: false,
    speedTestEnabled: true,
    questionBankEnabled: true,
    offlineDownloadEnabled: true,
    aiTranslationEnabled: true,
  },
  syllabusSync: {
    enabled: false,
    overrides: {},
  },
  telemetry: {
    enabled: false,
  },
  adsControl: {
    enabled: false,
    syncFromWebAds: true,
    showInHome: false,
    showInQuestionBank: false,
    showAfterResult: false,
    inlineInterval: 5,
    customPromo: {
      badge: "PRO PASS",
      title: "Unlock Complete SSC Test Pass",
      subtitle: "Unlimited mock tests, PDFs & bilingual detailed solutions.",
      ctaText: "View Plans →",
      targetUrl: "https://ssczone.com/pricing",
    },
    admob: {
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
      noteRectEnabled: true,
      resultReviewAdsEnabled: true,
      resultReviewInterval: 15,
      resultReviewMaxAds: 3,
      caInlineAdEnabled: false,
      caInlineAdEvery: 6,
      noteOfflineRewardedEnabled: false,
      sessionInterstitialEnabled: true,
      sessionInterstitialMinutes: 10,
      pdfExitInterstitialEnabled: true,
      pdfExitCountThreshold: 1,
      pdfOpenInterstitialEnabled: true,
      pdfOpenCountThreshold: 5,
      pdfInterstitialCooldownSeconds: 60,
    },
  },
  packagesControl: {
    enabled: false,
    paywallMode: "banner_only",
    freePapersLimit: 5,
    upgradeTitle: "Upgrade to SSCZone Pro",
    upgradeSubtitle: "Unlock all shift papers & full solutions",
    upgradeUrl: "https://ssczone.com/pricing",
  },
  examTimerPolicy: {
    enabled: true,
    defaultRule: {
      defaultTimerMode: "sectional",
      allowStudentSwitch: true,
      sectionMinutes: 15,
      compositeMinutes: 0,
    },
    byExam: {
      "ssc-cgl": {
        defaultTimerMode: "sectional",
        allowStudentSwitch: true,
        sectionMinutes: 15,
        compositeMinutes: 60,
      },
      "ssc-chsl": {
        defaultTimerMode: "sectional",
        allowStudentSwitch: true,
        sectionMinutes: 15,
        compositeMinutes: 60,
      },
      "ssc-cpo": {
        defaultTimerMode: "sectional",
        allowStudentSwitch: true,
        sectionMinutes: 15,
        compositeMinutes: 120,
      },
      "ssc-mts": {
        defaultTimerMode: "composite",
        allowStudentSwitch: true,
        sectionMinutes: 15,
        compositeMinutes: 90,
      },
      "ssc-gd": {
        defaultTimerMode: "composite",
        allowStudentSwitch: true,
        sectionMinutes: 15,
        compositeMinutes: 60,
      },
    },
  },
  examMarkingPolicy: {
    enabled: true,
    defaultRule: { positiveMarks: 2, negativeMarks: 0.5 },
    byExam: {
      "ssc-cgl": { positiveMarks: 2, negativeMarks: 0.5 },
      "ssc-cgl-tier-2": { positiveMarks: 3, negativeMarks: 1 },
      "ssc-chsl": { positiveMarks: 2, negativeMarks: 0.5 },
      "ssc-chsl-tier-2": { positiveMarks: 3, negativeMarks: 1 },
      "ssc-cpo": { positiveMarks: 1, negativeMarks: 0.25 },
      "ssc-mts": { positiveMarks: 3, negativeMarks: 0 },
      "ssc-gd": { positiveMarks: 2, negativeMarks: 0.25 },
      "ssc-steno": { positiveMarks: 1, negativeMarks: 0.25 },
      "ssc-selection-post": { positiveMarks: 2, negativeMarks: 0.5 },
    },
  },
  focusTimerConfig: {
    enabled: true,
    defaultDailyGoalMinutes: 120,
    presets: [
      { id: "pom25", labelEn: "25m Focus", labelHi: "25 मि फोकस", minutes: 25, mode: "focus" },
      { id: "deep45", labelEn: "45m Deep", labelHi: "45 मि डीप", minutes: 45, mode: "focus" },
      { id: "mock60", labelEn: "60m Marathon", labelHi: "60 मि मैराथन", minutes: 60, mode: "focus" },
      { id: "quick1", labelEn: "1m Quick", labelHi: "1 मि त्वरित", minutes: 1, mode: "focus" },
      { id: "brk5", labelEn: "5m Break", labelHi: "5 मि ब्रेक", minutes: 5, mode: "break" },
      { id: "brk15", labelEn: "15m Rest", labelHi: "15 मि विश्राम", minutes: 15, mode: "break" },
    ],
  },
  appLinks: {
    enabled: true,
    supportEmail: "support@ssczone.com",
    websiteBaseUrl: "https://ssczone.com",
    privacyUrl: "https://ssczone.com/privacy",
    termsUrl: "https://ssczone.com/terms",
    deleteAccountUrl: "https://ssczone.com/delete-account",
    telegramUrl: "",
    youtubeUrl: "",
  },
  shareApp: {
    enabled: true,
    shareTitle: "SSCZone — SSC PYQs, Mock Tests & Tracker",
    shareMessage:
      "Prepare smarter for SSC CGL, CHSL, CPO & MTS with 125+ real PYQ shift papers, 20,480+ MCQs & syllabus tracker on SSCZone!",
    shareUrl: "https://play.google.com/store/apps/details?id=com.ssczone.app",
    showInAccount: true,
    showInHomeHeader: true,
    showInResult: true,
  },
  moreApps: {
    enabled: true,
    sectionTitle: "SHARE & OUR OTHER APPS",
    developerTitle: "Our Other Apps (Bluemark)",
    developerSubtitle: "Explore all apps published by Bluemark on Google Play",
    developerBadge: "PLAY STORE",
    developerUrl: "https://play.google.com/store/apps/developer?id=bluemark",
    showDeveloperRow: true,
    items: [],
  },
  pushNotifications: {
    enabled: true,
    projectId: "ssczone-app-push",
    defaultChannelName: "SSCZone Alerts & Quizzes",
    askPermissionAfterOnboarding: true,
  },
  badgesControl: {
    showLatestPaperYearBadge: false,
    latestPaperBadgeText: "Latest {year}",
  },
};

function normalizeExamPolicySlug(rawInput?: string): string {
  const raw = (rawInput || "").toLowerCase().trim();
  if (!raw) return "";
  if (raw.includes("chsl")) return "ssc-chsl";
  if (raw.includes("cpo")) return "ssc-cpo";
  if (raw.includes("mts")) return "ssc-mts";
  if (raw.includes("gd")) return "ssc-gd";
  if (raw.includes("steno")) return "ssc-steno";
  if (raw.includes("selection post") || raw.includes("selection-post")) return "ssc-selection-post";
  if (raw.includes("cgl")) return "ssc-cgl";
  return "";
}

function mergeTimerRule(base: ExamTimerRule, patch?: any): ExamTimerRule {
  if (!patch || typeof patch !== "object") return base;
  return {
    defaultTimerMode: patch.defaultTimerMode === "composite" ? "composite" : patch.defaultTimerMode === "sectional" ? "sectional" : base.defaultTimerMode,
    allowStudentSwitch:
      typeof patch.allowStudentSwitch === "boolean"
        ? patch.allowStudentSwitch
        : base.allowStudentSwitch,
    sectionMinutes:
      typeof patch.sectionMinutes === "number" && patch.sectionMinutes >= 1
        ? Math.min(120, Math.round(patch.sectionMinutes))
        : base.sectionMinutes,
    compositeMinutes:
      typeof patch.compositeMinutes === "number" && patch.compositeMinutes >= 0
        ? Math.min(240, Math.round(patch.compositeMinutes))
        : base.compositeMinutes ?? 0,
  };
}

function mergeMarkingRule(base: ExamMarkingRule, patch?: any): ExamMarkingRule {
  if (!patch || typeof patch !== "object") return base;
  const pos = Number(patch.positiveMarks);
  const neg = Number(patch.negativeMarks);
  return {
    positiveMarks: Number.isFinite(pos) && pos > 0 ? Math.min(20, Number(pos.toFixed(2))) : base.positiveMarks,
    negativeMarks: Number.isFinite(neg) && neg >= 0 ? Math.min(10, Number(neg.toFixed(2))) : base.negativeMarks,
  };
}

export function resolveExamTimerRule(
  policy?: ExamTimerPolicyConfig | null,
  examSlugOrTitle?: string
): ExamTimerRule {
  const fallback = DEFAULT_MOBILE_APP_CONFIG.examTimerPolicy.defaultRule;
  if (!policy) return fallback;
  const def = mergeTimerRule(fallback, policy.defaultRule);
  if (!policy.enabled) return def;

  const byExam = policy.byExam || {};
  const raw = (examSlugOrTitle || "").toLowerCase().trim();
  if (!raw) return def;

  if (byExam[raw]) return mergeTimerRule(def, byExam[raw]);

  const normalizedSlug = normalizeExamPolicySlug(raw);
  if (normalizedSlug && byExam[normalizedSlug]) {
    return mergeTimerRule(def, byExam[normalizedSlug]);
  }

  for (const [k, rule] of Object.entries(byExam)) {
    const cleanKey = k.toLowerCase().trim();
    if (cleanKey && raw.includes(cleanKey)) {
      return mergeTimerRule(def, rule);
    }
  }

  return def;
}

export function resolveExamMarkingRule(
  policy?: ExamMarkingPolicyConfig | null,
  examSlugOrTitle?: string | null,
  paperTitle?: string | null
): ExamMarkingRule {
  const fallback = DEFAULT_MOBILE_APP_CONFIG.examMarkingPolicy.defaultRule;
  const def = mergeMarkingRule(fallback, policy?.defaultRule);
  if (!policy || !policy.enabled) return def;

  const byExam = policy.byExam || {};
  const rawExam = (examSlugOrTitle || "").toLowerCase().trim();
  const rawPaper = (paperTitle || "").toLowerCase().trim();
  const combined = `${rawExam} ${rawPaper}`.trim();
  const isTier2 = /tier[- ]?ii|tier[- ]?2|mains/i.test(rawPaper);

  const normalizedSlug = normalizeExamPolicySlug(rawExam) || normalizeExamPolicySlug(rawPaper);
  if (isTier2 && normalizedSlug) {
    const tier2Key = `${normalizedSlug}-tier-2`;
    if (byExam[tier2Key]) return mergeMarkingRule(def, byExam[tier2Key]);
    if (byExam["ssc-cgl-tier-2"] && (normalizedSlug === "ssc-cgl" || normalizedSlug === "ssc-chsl")) {
      return mergeMarkingRule(def, byExam["ssc-cgl-tier-2"]);
    }
  }

  if (rawExam && byExam[rawExam]) return mergeMarkingRule(def, byExam[rawExam]);
  if (normalizedSlug && byExam[normalizedSlug]) return mergeMarkingRule(def, byExam[normalizedSlug]);

  for (const [k, rule] of Object.entries(byExam)) {
    const cleanKey = k.toLowerCase().trim();
    if (cleanKey && !cleanKey.endsWith("-tier-2") && combined.includes(cleanKey)) {
      return mergeMarkingRule(def, rule);
    }
  }

  return def;
}

export function mergeMobileAppConfig(raw: any): MobileAppConfig {
  const src = raw && typeof raw === "object" ? raw : {};
  const mergedDefaultRule = mergeTimerRule(
    DEFAULT_MOBILE_APP_CONFIG.examTimerPolicy.defaultRule,
    src.examTimerPolicy?.defaultRule
  );
  const mergedByExam: Record<string, ExamTimerRule> = {
    ...DEFAULT_MOBILE_APP_CONFIG.examTimerPolicy.byExam,
  };
  if (src.examTimerPolicy?.byExam && typeof src.examTimerPolicy.byExam === "object") {
    for (const [slug, rule] of Object.entries(src.examTimerPolicy.byExam)) {
      const clean = slug.toLowerCase().trim();
      if (!clean) continue;
      mergedByExam[clean] = mergeTimerRule(mergedDefaultRule, rule);
    }
  }

  const mergedMarkingDefault = mergeMarkingRule(
    DEFAULT_MOBILE_APP_CONFIG.examMarkingPolicy.defaultRule,
    src.examMarkingPolicy?.defaultRule
  );
  const mergedMarkingByExam: Record<string, ExamMarkingRule> = {
    ...DEFAULT_MOBILE_APP_CONFIG.examMarkingPolicy.byExam,
  };
  if (src.examMarkingPolicy?.byExam && typeof src.examMarkingPolicy.byExam === "object") {
    for (const [slug, rule] of Object.entries(src.examMarkingPolicy.byExam)) {
      const clean = slug.toLowerCase().trim();
      if (!clean) continue;
      mergedMarkingByExam[clean] = mergeMarkingRule(mergedMarkingDefault, rule);
    }
  }

  const sanitizedPresets: FocusTimerPresetItem[] = Array.isArray(src.focusTimerConfig?.presets)
    ? src.focusTimerConfig.presets
        .filter((p: any) => p && typeof p.minutes === "number" && p.minutes >= 1)
        .map((p: any, idx: number) => ({
          id: String(p.id || `preset_${idx + 1}`),
          labelEn: String(p.labelEn || `${Math.round(p.minutes)}m Focus`).trim(),
          labelHi: String(p.labelHi || `${Math.round(p.minutes)} मि`).trim(),
          minutes: Math.max(1, Math.min(180, Math.round(p.minutes))),
          mode: p.mode === "break" ? "break" : "focus",
        }))
    : DEFAULT_MOBILE_APP_CONFIG.focusTimerConfig.presets;

  const rawGoal = Number(src.focusTimerConfig?.defaultDailyGoalMinutes);
  const safeGoal =
    Number.isFinite(rawGoal) && rawGoal >= 15
      ? Math.min(600, Math.round(rawGoal))
      : DEFAULT_MOBILE_APP_CONFIG.focusTimerConfig.defaultDailyGoalMinutes;

  return {
    ...DEFAULT_MOBILE_APP_CONFIG,
    ...src,
    announcement: {
      ...DEFAULT_MOBILE_APP_CONFIG.announcement,
      ...(src.announcement || {}),
    },
    version: {
      ...DEFAULT_MOBILE_APP_CONFIG.version,
      ...(src.version || {}),
    },
    features: {
      ...DEFAULT_MOBILE_APP_CONFIG.features,
      ...(src.features || {}),
    },
    homeBanners: Array.isArray(src.homeBanners)
      ? src.homeBanners
      : DEFAULT_MOBILE_APP_CONFIG.homeBanners,
    countdown: {
      ...DEFAULT_MOBILE_APP_CONFIG.countdown,
      ...(src.countdown || {}),
    },
    notificationsFeed: {
      ...DEFAULT_MOBILE_APP_CONFIG.notificationsFeed,
      ...(src.notificationsFeed || {}),
      items: Array.isArray(src.notificationsFeed?.items)
        ? src.notificationsFeed.items
        : [],
    },
    homeLayout: {
      ...DEFAULT_MOBILE_APP_CONFIG.homeLayout,
      ...(src.homeLayout || {}),
      sections: (() => {
        const raw =
          Array.isArray(src.homeLayout?.sections) && src.homeLayout.sections.length > 0
            ? [...src.homeLayout.sections]
            : [...DEFAULT_HOME_SECTIONS];
        for (const def of DEFAULT_HOME_SECTIONS) {
          if (!raw.some((s: any) => s?.id === def.id)) {
            if (def.id === "top_quick_grid") {
              const bannerIdx = raw.findIndex((s: any) => s?.id === "home_banners");
              raw.splice(bannerIdx >= 0 ? bannerIdx + 1 : 0, 0, def);
            } else {
              raw.push(def);
            }
          }
        }
        return raw;
      })(),
      moduleBadges: {
        ...DEFAULT_MOBILE_APP_CONFIG.homeLayout.moduleBadges,
        ...(src.homeLayout?.moduleBadges || {}),
      },
    },
    topQuickGrid: {
      enabled:
        typeof src.topQuickGrid?.enabled === "boolean"
          ? src.topQuickGrid.enabled
          : DEFAULT_TOP_QUICK_GRID.enabled,
      title: String(src.topQuickGrid?.title || DEFAULT_TOP_QUICK_GRID.title),
      columns: src.topQuickGrid?.columns === 2 ? 2 : 3,
      items:
        Array.isArray(src.topQuickGrid?.items) && src.topQuickGrid.items.length > 0
          ? src.topQuickGrid.items
          : DEFAULT_TOP_QUICK_GRID.items,
    },
    ncertQuickGrid: {
      enabled:
        typeof src.ncertQuickGrid?.enabled === "boolean"
          ? src.ncertQuickGrid.enabled
          : DEFAULT_NCERT_QUICK_GRID.enabled,
      title: String(src.ncertQuickGrid?.title || DEFAULT_NCERT_QUICK_GRID.title),
      columns: src.ncertQuickGrid?.columns === 3 ? 3 : 2,
      items:
        Array.isArray(src.ncertQuickGrid?.items) && src.ncertQuickGrid.items.length > 0
          ? src.ncertQuickGrid.items
          : DEFAULT_NCERT_QUICK_GRID.items,
    },
    studyModulesControl: {
      enabled: Boolean(src.studyModulesControl?.enabled),
      sectionSubtitle:
        typeof src.studyModulesControl?.sectionSubtitle === "string" &&
        src.studyModulesControl.sectionSubtitle.trim()
          ? src.studyModulesControl.sectionSubtitle
          : "Live sync with SSCZone",
      items: (() => {
        const raw = Array.isArray(src.studyModulesControl?.items)
          ? src.studyModulesControl.items
          : [];
        const byId = new Map(DEFAULT_BUILTIN_STUDY_MODULES.map((m) => [m.id, m]));
        const seen = new Set<string>();
        const merged: BuiltInStudyModuleConfig[] = [];
        for (const item of raw) {
          if (!item || !byId.has(item.id) || seen.has(item.id)) continue;
          seen.add(item.id);
          const def = byId.get(item.id)!;
          merged.push({
            id: def.id,
            title: typeof item.title === "string" && item.title.trim() ? item.title : def.title,
            subtitle: typeof item.subtitle === "string" ? item.subtitle : def.subtitle,
            badge: typeof item.badge === "string" ? item.badge : def.badge,
            color: item.color || def.color,
            visible: typeof item.visible === "boolean" ? item.visible : def.visible,
            fullWidth: typeof item.fullWidth === "boolean" ? item.fullWidth : def.fullWidth,
          });
        }
        for (const def of DEFAULT_BUILTIN_STUDY_MODULES) {
          if (!seen.has(def.id)) merged.push({ ...def });
        }
        return merged;
      })(),
    },
    customStudyModules: {
      ...DEFAULT_MOBILE_APP_CONFIG.customStudyModules,
      ...(src.customStudyModules || {}),
      items: Array.isArray(src.customStudyModules?.items)
        ? src.customStudyModules.items
        : DEFAULT_MOBILE_APP_CONFIG.customStudyModules.items,
    },
    communityBanner: {
      ...DEFAULT_MOBILE_APP_CONFIG.communityBanner,
      ...(src.communityBanner || {}),
    },
    homeHeaderControl: {
      ...DEFAULT_MOBILE_APP_CONFIG.homeHeaderControl,
      ...(src.homeHeaderControl || {}),
    },
    accountRowsControl: {
      ...DEFAULT_MOBILE_APP_CONFIG.accountRowsControl,
      ...(src.accountRowsControl || {}),
    },
    toolSwitches: {
      ...DEFAULT_MOBILE_APP_CONFIG.toolSwitches,
      ...(src.toolSwitches || {}),
    },
    syllabusSync: {
      ...DEFAULT_MOBILE_APP_CONFIG.syllabusSync,
      ...(src.syllabusSync || {}),
      overrides:
        src.syllabusSync?.overrides && typeof src.syllabusSync.overrides === "object"
          ? src.syllabusSync.overrides
          : {},
    },
    telemetry: {
      ...DEFAULT_MOBILE_APP_CONFIG.telemetry,
      ...(src.telemetry || {}),
    },
    adsControl: {
      ...DEFAULT_MOBILE_APP_CONFIG.adsControl,
      ...(src.adsControl || {}),
      customPromo: {
        ...DEFAULT_MOBILE_APP_CONFIG.adsControl.customPromo,
        ...(src.adsControl?.customPromo || {}),
      },
      admob: {
        ...DEFAULT_MOBILE_APP_CONFIG.adsControl.admob!,
        ...(src.adsControl?.admob || {}),
      },
    },
    packagesControl: {
      ...DEFAULT_MOBILE_APP_CONFIG.packagesControl,
      ...(src.packagesControl || {}),
    },
    examTimerPolicy: {
      enabled:
        typeof src.examTimerPolicy?.enabled === "boolean"
          ? src.examTimerPolicy.enabled
          : DEFAULT_MOBILE_APP_CONFIG.examTimerPolicy.enabled,
      defaultRule: mergedDefaultRule,
      byExam: mergedByExam,
    },
    examMarkingPolicy: {
      enabled:
        typeof src.examMarkingPolicy?.enabled === "boolean"
          ? src.examMarkingPolicy.enabled
          : DEFAULT_MOBILE_APP_CONFIG.examMarkingPolicy.enabled,
      defaultRule: mergedMarkingDefault,
      byExam: mergedMarkingByExam,
    },
    focusTimerConfig: {
      enabled:
        typeof src.focusTimerConfig?.enabled === "boolean"
          ? src.focusTimerConfig.enabled
          : DEFAULT_MOBILE_APP_CONFIG.focusTimerConfig.enabled,
      defaultDailyGoalMinutes: safeGoal,
      presets:
        sanitizedPresets.length > 0
          ? sanitizedPresets
          : DEFAULT_MOBILE_APP_CONFIG.focusTimerConfig.presets,
    },
    appLinks: {
      ...DEFAULT_MOBILE_APP_CONFIG.appLinks,
      ...(src.appLinks || {}),
      enabled:
        typeof src.appLinks?.enabled === "boolean"
          ? src.appLinks.enabled
          : DEFAULT_MOBILE_APP_CONFIG.appLinks.enabled,
    },
    shareApp: {
      ...DEFAULT_MOBILE_APP_CONFIG.shareApp,
      ...(src.shareApp || {}),
      enabled:
        typeof src.shareApp?.enabled === "boolean"
          ? src.shareApp.enabled
          : DEFAULT_MOBILE_APP_CONFIG.shareApp.enabled,
      showInAccount:
        typeof src.shareApp?.showInAccount === "boolean"
          ? src.shareApp.showInAccount
          : DEFAULT_MOBILE_APP_CONFIG.shareApp.showInAccount,
      showInHomeHeader:
        typeof src.shareApp?.showInHomeHeader === "boolean"
          ? src.shareApp.showInHomeHeader
          : DEFAULT_MOBILE_APP_CONFIG.shareApp.showInHomeHeader,
      showInResult:
        typeof src.shareApp?.showInResult === "boolean"
          ? src.shareApp.showInResult
          : DEFAULT_MOBILE_APP_CONFIG.shareApp.showInResult,
    },
    moreApps: {
      ...DEFAULT_MOBILE_APP_CONFIG.moreApps,
      ...(src.moreApps || {}),
      enabled:
        typeof src.moreApps?.enabled === "boolean"
          ? src.moreApps.enabled
          : DEFAULT_MOBILE_APP_CONFIG.moreApps.enabled,
      showDeveloperRow:
        typeof src.moreApps?.showDeveloperRow === "boolean"
          ? src.moreApps.showDeveloperRow
          : DEFAULT_MOBILE_APP_CONFIG.moreApps.showDeveloperRow,
      items: Array.isArray(src.moreApps?.items)
        ? src.moreApps.items
            .filter((item: any) => item && typeof item === "object")
            .map((item: any, idx: number) => ({
              id: String(item.id || `app_${idx + 1}`),
              title: String(item.title || "").trim(),
              subtitle: String(item.subtitle || "").trim(),
              badge: String(item.badge || "").trim(),
              url: String(item.url || "").trim(),
              active: item.active !== false,
            }))
        : [],
    },
    pushNotifications: {
      ...DEFAULT_MOBILE_APP_CONFIG.pushNotifications,
      ...(src.pushNotifications || {}),
      enabled:
        typeof src.pushNotifications?.enabled === "boolean"
          ? src.pushNotifications.enabled
          : DEFAULT_MOBILE_APP_CONFIG.pushNotifications.enabled,
    },
    badgesControl: {
      showLatestPaperYearBadge:
        typeof src.badgesControl?.showLatestPaperYearBadge === "boolean"
          ? src.badgesControl.showLatestPaperYearBadge
          : DEFAULT_MOBILE_APP_CONFIG.badgesControl.showLatestPaperYearBadge,
      latestPaperBadgeText:
        typeof src.badgesControl?.latestPaperBadgeText === "string" &&
        src.badgesControl.latestPaperBadgeText.trim()
          ? src.badgesControl.latestPaperBadgeText.trim().slice(0, 24)
          : DEFAULT_MOBILE_APP_CONFIG.badgesControl.latestPaperBadgeText,
    },
  };
}
