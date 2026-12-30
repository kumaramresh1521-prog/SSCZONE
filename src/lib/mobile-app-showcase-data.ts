export interface AppScreenshotSlide {
  id: string;
  src: string;
  tabLabel: string;
  headline: string;
  subheadline: string;
  badge: string;
  highlights: string[];
  /** Raw phone screenshots without Play-Store promo framing get a sleek phone bezel wrapper */
  isRawScreen?: boolean;
}

export const APP_SCREENSHOT_SLIDES: AppScreenshotSlide[] = [
  {
    id: "home-hub",
    src: "/app-showcase/01-home-hub.jpg",
    tabLabel: "Home Hub",
    headline: "All-in-One SSC Preparation",
    subheadline:
      "Access Daily Quizzes, Current Affairs, Daily Vocab, Notes & PDFs, and Timed Speed Tests from one clean dashboard.",
    badge: "Official App",
    highlights: [
      "Global search across words, dictionary, papers, questions & notes",
      "Weekly study streak tracker and quick exam switcher",
      "100% free preparation synced with SSCZone web",
    ],
  },
  {
    id: "study-modules",
    src: "/app-showcase/02-study-modules.jpg",
    tabLabel: "Study Hub",
    headline: "Complete Study Modules Hub",
    subheadline:
      "Jump straight into Question Bank, Current Affairs, Blog & Guides, Notes & PDFs, PYQ Papers, Speed Tests, Focus Timer & Tools.",
    badge: "Study Modules",
    highlights: [
      "Clean 2-column grid for instant one-tap navigation",
      "Built-in Focus Timer and Candidate Tools inside the app",
      "Live remote updates without waiting for app rebuilds",
    ],
  },
  {
    id: "pyq-papers",
    src: "/app-showcase/03-pyq-papers.jpg",
    tabLabel: "PYQ Papers",
    headline: "Real Shift PYQ Papers",
    subheadline:
      "Filter by exam year and tier, attempt papers in authentic CBT test mode, or read solutions in Study mode.",
    badge: "Previous Years",
    highlights: [
      "Year and tier filters across SSC CGL, CHSL, CPO & MTS",
      "Authentic timer, question palette & instant score analysis",
      "Study mode with bilingual explanations and bookmark vault",
    ],
  },
  {
    id: "current-affairs",
    src: "/app-showcase/04-current-affairs.jpg",
    tabLabel: "Current Affairs",
    headline: "Daily Current Affairs & GK",
    subheadline:
      "Exam-focused daily summaries with bullet notes, static GK highlights, and smooth card-by-card swipe reading.",
    badge: "Daily Updates",
    highlights: [
      "Crisp vertical swipe view and fast virtualized List view",
      "Bilingual English & Hindi toggle with category filters",
      "Dedicated daily Current Affairs practice quiz tab",
    ],
  },
  {
    id: "vocab-studio",
    src: "/app-showcase/05-vocab-studio.jpg",
    tabLabel: "Vocab Studio",
    headline: "Master SSC Vocabulary & RC",
    subheadline:
      "Daily rotated words, idioms, one-word substitutions, synonyms/antonyms, flashcards, and Editorial RC quizzes.",
    badge: "Daily Vocab",
    highlights: [
      "Fresh daily vocabulary rotation every midnight (IST)",
      "Multi-set Reading Comprehension + Grammar quizzes",
      "Interactive flashcards with pronunciation & saved deck",
    ],
  },
  {
    id: "speed-tests",
    src: "/app-showcase/06-speed-tests.jpg",
    tabLabel: "Speed Tests",
    headline: "Custom Speed Tests",
    subheadline:
      "Pick your subject (Mixed, Quant, Reasoning, English, GK/GA) and question count for targeted timed practice.",
    badge: "Timed Practice",
    highlights: [
      "Choose 10, 15, or 25 questions with instant scoring",
      "Fresh randomized PYQs & topic questions every attempt",
      "Track accuracy, average pace per question & score trends",
    ],
  },
  {
    id: "syllabus-tracker",
    src: "/app-showcase/07-syllabus-tracker.jpg",
    tabLabel: "Syllabus",
    headline: "Smart Syllabus Tracker",
    subheadline:
      "Track Theory, PYQs, and Revisions chapter by chapter across every subject — synced with your web account.",
    badge: "Cloud Synced",
    highlights: [
      "High-weightage chapters highlighted automatically",
      "Filter Pending, High-Yield & Completed chapters instantly",
      "Add custom chapters and sync across phone and web",
    ],
  },
];

export const APP_BANNER_CRACK_SSC = "/app-showcase/banner-crack-ssc.jpg";
export const APP_BANNER_WEB_APP = "/app-showcase/banner-web-app.jpg";
export const DEFAULT_APK_CDN_URL = "https://doc.ssczone.com/apk/SSCZone.apk";
