import { getSiteSettingAsync, saveSiteSettingAsync } from "./site-settings";

export const CA_ITEMS_KEY = "current_affairs_items";
export const CA_CONFIG_KEY = "current_affairs_config";

export type CaCategoryId =
  | "appointments"
  | "awards"
  | "sports"
  | "schemes"
  | "science_defence"
  | "economy"
  | "summits"
  | "indices"
  | "books_days"
  | "national_gk";

export interface CaCategoryConfig {
  id: CaCategoryId;
  label: string;
  hindiLabel: string;
  icon: string;
  active: boolean;
}

export interface CaMcq {
  q_en: string;
  q_hi?: string;
  options: [string, string, string, string];
  ans: 0 | 1 | 2 | 3;
  note?: string;
}

export interface CurrentAffairsCard {
  id: string;
  date: string; // YYYY-MM-DD (IST)
  category: CaCategoryId;
  title_en: string;
  title_hi?: string;
  bullets_en: string[];
  bullets_hi?: string[];
  static_gk_en?: string;
  static_gk_hi?: string;
  source_name: string;
  source_url?: string;
  image_url?: string;
  summary_en?: string;
  summary_hi?: string;
  ssc_score: number; // 0..100
  status: "draft" | "approved" | "skipped";
  is_pinned?: boolean;
  is_high_impact?: boolean;
  mcq?: CaMcq | null;
  mcqs?: CaMcq[];
  dedup_hash?: string;
  created_at: string;
  updated_at: string;
}

export type CaNewsGroup = "official" | "editorial" | "economy" | "national";

export interface CaNewsSource {
  id: string;
  name: string;
  shortCode: string;
  subtitle: string;
  url: string;
  group: CaNewsGroup;
  color: "indigo" | "sky" | "teal" | "amber" | "emerald" | "rose" | "violet";
  active: boolean;
}

export interface CurrentAffairsConfig {
  enabled: boolean;
  renderMode: "native" | "webview";
  headerTitle: string;
  showCalendar: boolean;
  showBullets: boolean;
  showHeroArt: boolean;
  showStaticGk: boolean;
  showMcq: boolean;
  showNewsTab: boolean;
  dailyQuota: number;
  adEnabled: boolean; // Inline AdMob 300x250 in Native mode ONLY (never in WebView!)
  adEvery: number;
  autoApproveOfficialScore: number; // 0 = never auto-approve; e.g. 92 = auto-approve PIB/RBI >= 92
  categories: CaCategoryConfig[];
  newsSources: CaNewsSource[];
  updatedAt?: string;
}

export const DEFAULT_CA_NEWS_SOURCES: CaNewsSource[] = [
  {
    id: "ns_pib",
    name: "PIB India",
    shortCode: "PIB",
    subtitle: "Govt schemes, cabinet decisions & official releases",
    url: "https://www.pib.gov.in/",
    group: "official",
    color: "amber",
    active: true,
  },
  {
    id: "ns_rbi",
    name: "RBI Press Releases",
    shortCode: "RBI",
    subtitle: "Monetary policy, repo rate & banking updates",
    url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx",
    group: "official",
    color: "indigo",
    active: true,
  },
  {
    id: "ns_hindu",
    name: "The Hindu",
    shortCode: "TH",
    subtitle: "Top pick for editorials, polity & reading comp.",
    url: "https://www.thehindu.com/opinion/editorial/",
    group: "editorial",
    color: "sky",
    active: true,
  },
  {
    id: "ns_ie",
    name: "Indian Express",
    shortCode: "IE",
    subtitle: "Explained series & exam-oriented opinion pieces",
    url: "https://indianexpress.com/section/explained/",
    group: "editorial",
    color: "rose",
    active: true,
  },
  {
    id: "ns_mint",
    name: "Livemint",
    shortCode: "LM",
    subtitle: "Economy, policy & crisp business summaries",
    url: "https://www.livemint.com/economy",
    group: "economy",
    color: "emerald",
    active: true,
  },
  {
    id: "ns_bs",
    name: "Business Standard",
    shortCode: "BS",
    subtitle: "Macro economy, finance & government reforms",
    url: "https://www.business-standard.com/economy",
    group: "economy",
    color: "teal",
    active: true,
  },
  {
    id: "ns_toi",
    name: "Times of India",
    shortCode: "TOI",
    subtitle: "Daily national headlines & current affairs",
    url: "https://timesofindia.indiatimes.com/india",
    group: "national",
    color: "violet",
    active: true,
  },
  {
    id: "ns_ht",
    name: "Hindustan Times",
    shortCode: "HT",
    subtitle: "India news, governance & science briefs",
    url: "https://www.hindustantimes.com/india-news",
    group: "national",
    color: "sky",
    active: true,
  },
  {
    id: "ns_et",
    name: "Economic Times",
    shortCode: "ET",
    subtitle: "Budget, GDP, inflation & markets digest",
    url: "https://economictimes.indiatimes.com/news/economy",
    group: "economy",
    color: "amber",
    active: true,
  },
  {
    id: "ns_fe",
    name: "Financial Express",
    shortCode: "FE",
    subtitle: "Policy updates, banking & fiscal trends",
    url: "https://www.financialexpress.com/policy/economy/",
    group: "economy",
    color: "indigo",
    active: true,
  },
  {
    id: "ns_hbl",
    name: "Hindu BusinessLine",
    shortCode: "BL",
    subtitle: "Agriculture, trade & economic indicators",
    url: "https://www.thehindubusinessline.com/economy/",
    group: "economy",
    color: "teal",
    active: true,
  },
  {
    id: "ns_tribune",
    name: "The Tribune",
    shortCode: "TR",
    subtitle: "National affairs, defence & northern states",
    url: "https://www.tribuneindia.com/news/nation",
    group: "national",
    color: "emerald",
    active: true,
  },
  {
    id: "ns_dc",
    name: "Deccan Chronicle",
    shortCode: "DC",
    subtitle: "National & southern regional news coverage",
    url: "https://www.deccanchronicle.com/nation",
    group: "national",
    color: "rose",
    active: true,
  },
];

export const DEFAULT_CA_CATEGORIES: CaCategoryConfig[] = [
  { id: "appointments", label: "Appointments", hindiLabel: "नियुक्तियाँ", icon: "landmark", active: true },
  { id: "awards", label: "Awards", hindiLabel: "पुरस्कार", icon: "award", active: true },
  { id: "sports", label: "Sports", hindiLabel: "खेल", icon: "trophy", active: true },
  { id: "schemes", label: "Govt Schemes", hindiLabel: "सरकारी योजनाएँ", icon: "file-text", active: true },
  { id: "science_defence", label: "Science & Defence", hindiLabel: "विज्ञान व रक्षा", icon: "rocket", active: true },
  { id: "economy", label: "Economy & RBI", hindiLabel: "अर्थव्यवस्था", icon: "trending-up", active: true },
  { id: "summits", label: "Summits & MoUs", hindiLabel: "सम्मेलन व समझौते", icon: "globe", active: true },
  { id: "indices", label: "Ranks & Indices", hindiLabel: "रैंक व सूचकांक", icon: "bar-chart", active: true },
  { id: "books_days", label: "Books & Days", hindiLabel: "पुस्तकें व दिवस", icon: "book", active: true },
  { id: "national_gk", label: "National GK", hindiLabel: "राष्ट्रीय जीके", icon: "map", active: true },
];

export const DEFAULT_CA_CONFIG: CurrentAffairsConfig = {
  enabled: true,
  renderMode: "native",
  headerTitle: "Current Affairs",
  showCalendar: true,
  showBullets: true,
  showHeroArt: true,
  showStaticGk: true,
  showMcq: true,
  showNewsTab: true,
  dailyQuota: 10,
  adEnabled: false, // Safe OFF by default until AdMob status is Ready
  adEvery: 6,
  autoApproveOfficialScore: 0, // Require Admin approval by default (strict quality!)
  categories: DEFAULT_CA_CATEGORIES,
  newsSources: DEFAULT_CA_NEWS_SOURCES,
};

export function getIstTodayIso(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

// No hardcoded fake/seed cards — return empty array until real items are added in Admin Panel.
export function getSeedCurrentAffairs(): CurrentAffairsCard[] {
  return [];
}

export async function getCaConfigAsync(options?: { fresh?: boolean }): Promise<CurrentAffairsConfig> {
  const saved = await getSiteSettingAsync<Partial<CurrentAffairsConfig> | null>(
    CA_CONFIG_KEY,
    null,
    options
  );
  if (!saved || typeof saved !== "object") return DEFAULT_CA_CONFIG;

  const mergedCats =
    Array.isArray(saved.categories) && saved.categories.length > 0
      ? saved.categories
      : DEFAULT_CA_CATEGORIES;

  const mergedNewsSources =
    Array.isArray(saved.newsSources) && saved.newsSources.length > 0
      ? saved.newsSources
      : DEFAULT_CA_NEWS_SOURCES;

  return {
    ...DEFAULT_CA_CONFIG,
    ...saved,
    showNewsTab: typeof saved.showNewsTab === "boolean" ? saved.showNewsTab : true,
    categories: mergedCats,
    newsSources: mergedNewsSources,
    dailyQuota: Math.min(30, Math.max(1, Number(saved.dailyQuota ?? DEFAULT_CA_CONFIG.dailyQuota))),
    adEvery: Math.min(20, Math.max(3, Number(saved.adEvery ?? DEFAULT_CA_CONFIG.adEvery))),
    autoApproveOfficialScore: Math.min(
      100,
      Math.max(0, Number(saved.autoApproveOfficialScore ?? 0))
    ),
  };
}

export async function saveCaConfigAsync(config: CurrentAffairsConfig): Promise<boolean> {
  return saveSiteSettingAsync(CA_CONFIG_KEY, {
    ...config,
    updatedAt: new Date().toISOString(),
  });
}

export async function getCaCardsAsync(options?: { fresh?: boolean }): Promise<CurrentAffairsCard[]> {
  const saved = await getSiteSettingAsync<CurrentAffairsCard[] | null>(
    CA_ITEMS_KEY,
    null,
    options
  );
  if (!Array.isArray(saved)) return [];
  return saved.filter((c) => c && !String(c.id || "").startsWith("ca_seed_"));
}

export async function saveCaCardsAsync(cards: CurrentAffairsCard[]): Promise<boolean> {
  return saveSiteSettingAsync(CA_ITEMS_KEY, cards);
}
