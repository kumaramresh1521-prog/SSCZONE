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
  ssc_score: number; // 0..100
  status: "draft" | "approved" | "skipped";
  is_pinned?: boolean;
  is_high_impact?: boolean;
  mcq?: CaMcq | null;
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

// Clean factual seed capsules so Calendar + Feed + Quiz work immediately on Day 1
export function getSeedCurrentAffairs(): CurrentAffairsCard[] {
  const now = new Date().toISOString();
  const today = getIstTodayIso();
  const dayOffset = (offset: number) => {
    const dt = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + offset * 86400 * 1000);
    return dt.toISOString().slice(0, 10);
  };

  return [
    {
      id: "ca_seed_navic",
      date: today,
      category: "science_defence",
      title_en: "NavIC Regional Navigation System & L1 Civilian Band",
      title_hi: "NavIC क्षेत्रीय नेविगेशन प्रणाली एवं सिविलियन L1 बैंड",
      bullets_en: [
        "NavIC (IRNSS) provides positioning across India and 1,500 km around its borders.",
        "Second-generation satellites add the L1 civilian band for smartphone compatibility.",
        "Operated by ISRO with indigenous Rubidium atomic clocks.",
      ],
      bullets_hi: [
        "NavIC भारत और सीमाओं के 1,500 किमी आसपास तक सटीक लोकेशन देता है।",
        "दूसरी पीढ़ी के उपग्रहों में स्मार्टफोन सपोर्ट हेतु L1 बैंड जोड़ा गया।",
        "ISRO द्वारा स्वदेशी रुबिडियम एटॉमिक क्लॉक के साथ संचालित।",
      ],
      static_gk_en: "ISRO HQ: Bengaluru · Founded: 15 Aug 1969 · First Chairman: Dr. Vikram Sarabhai",
      static_gk_hi: "ISRO मुख्यालय: बेंगलुरु · स्थापना: 15 अगस्त 1969 · प्रथम अध्यक्ष: विक्रम साराभाई",
      source_name: "ISRO Official",
      source_url: "https://www.isro.gov.in/",
      ssc_score: 96,
      status: "approved",
      is_pinned: true,
      is_high_impact: true,
      mcq: {
        q_en: "Which new band in second-generation NavIC satellites improves smartphone support?",
        q_hi: "दूसरी पीढ़ी के NavIC उपग्रहों में कौन-सा नया बैंड स्मार्टफोन सपोर्ट बढ़ाता है?",
        options: ["L1 Band", "X Band", "Ka Band", "UHF Band"],
        ans: 0,
        note: "L1 civilian band matches consumer mobile GNSS chips.",
      },
      created_at: now,
      updated_at: now,
    },
    {
      id: "ca_seed_rbi_mpc",
      date: today,
      category: "economy",
      title_en: "RBI Monetary Policy Committee (MPC) & Inflation Target Band",
      title_hi: "RBI मौद्रिक नीति समिति (MPC) एवं मुद्रास्फीति लक्ष्य",
      bullets_en: [
        "6-member MPC (3 from RBI + 3 external) decides the benchmark Repo Rate.",
        "Mandated CPI retail inflation target is 4% within a ±2% band (2% to 6%).",
        "Created under amended RBI Act, 1934; meets at least four times a year.",
      ],
      bullets_hi: [
        "6 सदस्यीय MPC (3 RBI + 3 बाहरी) रेपो दर तय करती है।",
        "खुदरा मुद्रास्फीति (CPI) का लक्ष्य 4% (±2% दायरा, 2% से 6%) है।",
        "RBI अधिनियम, 1934 के तहत गठित; वर्ष में कम से कम 4 बैठकें।",
      ],
      static_gk_en: "RBI Est.: 1 Apr 1935 (Hilton Young Comm.) · Nationalized: 1949 · HQ: Mumbai",
      static_gk_hi: "RBI स्थापना: 1 अप्रैल 1935 · राष्ट्रीयकरण: 1949 · मुख्यालय: मुंबई",
      source_name: "RBI Official",
      source_url: "https://www.rbi.org.in/",
      ssc_score: 94,
      status: "approved",
      is_pinned: false,
      is_high_impact: true,
      mcq: {
        q_en: "How many total members comprise India’s Monetary Policy Committee (MPC)?",
        q_hi: "भारत की मौद्रिक नीति समिति (MPC) में कुल कितने सदस्य होते हैं?",
        options: ["4", "5", "6", "8"],
        ans: 2,
        note: "MPC has 3 RBI officials (led by Governor) + 3 Govt-appointed members.",
      },
      created_at: now,
      updated_at: now,
    },
    {
      id: "ca_seed_cag",
      date: today,
      category: "appointments",
      title_en: "Key Constitutional Appointments & Articles for SSC Revision",
      title_hi: "प्रमुख संवैधानिक नियुक्तियाँ एवं अनुच्छेद रिवीजन",
      bullets_en: [
        "President appoints the CAG, Attorney General, Chief Election Commissioner & UPSC Chair.",
        "CAG audits Union and State government accounts as guardian of public purse.",
        "Attorney General is the highest law officer of India under Article 76.",
      ],
      bullets_hi: [
        "राष्ट्रपति CAG, महान्यायवादी, मुख्य चुनाव आयुक्त व UPSC अध्यक्ष नियुक्त करते हैं।",
        "CAG केंद्र व राज्य सरकारों के खातों का ऑडिट करता है।",
        "महान्यायवादी अनुच्छेद 76 के तहत भारत का सर्वोच्च विधि अधिकारी है।",
      ],
      static_gk_en: "CAG: Art. 148 · Attorney General: Art. 76 · ECI: Art. 324 · Finance Comm.: Art. 280",
      static_gk_hi: "CAG: अनु. 148 · महान्यायवादी: अनु. 76 · निर्वाचन आयोग: अनु. 324 · वित्त आयोग: अनु. 280",
      source_name: "Indian Polity Reference",
      source_url: "https://www.pib.gov.in/",
      ssc_score: 92,
      status: "approved",
      is_pinned: false,
      is_high_impact: true,
      mcq: {
        q_en: "Which Article of the Indian Constitution establishes the CAG?",
        q_hi: "भारतीय संविधान का कौन-सा अनुच्छेद CAG से संबंधित है?",
        options: ["Article 76", "Article 148", "Article 280", "Article 324"],
        ans: 1,
        note: "Article 148 establishes the Comptroller and Auditor General of India.",
      },
      created_at: now,
      updated_at: now,
    },
    {
      id: "ca_seed_sahitya",
      date: dayOffset(-1),
      category: "awards",
      title_en: "Sahitya Akademi Awards: 24 Recognized Indian Languages",
      title_hi: "साहित्य अकादमी पुरस्कार: 24 मान्यता प्राप्त भाषाएँ",
      bullets_en: [
        "Presented annually for outstanding literary works in 24 languages.",
        "Includes 22 Eighth Schedule languages plus English and Rajasthani.",
        "Separate honours include Yuva Puraskar and Bal Sahitya Puraskar.",
      ],
      bullets_hi: [
        "प्रतिवर्ष 24 भाषाओं में उत्कृष्ट साहित्य रचना के लिए प्रदान किया जाता है।",
        "8वीं अनुसूची की 22 भाषाएँ + अंग्रेजी और राजस्थानी शामिल।",
        "युवा पुरस्कार और बाल साहित्य पुरस्कार भी इसके अंतर्गत दिए जाते हैं।",
      ],
      static_gk_en: "Sahitya Akademi Est.: 1954 · HQ: New Delhi · 1st Jnanpith: G. Sankara Kurup",
      static_gk_hi: "साहित्य अकादमी स्थापना: 1954 · मुख्यालय: नई दिल्ली",
      source_name: "SSCZone Editorial",
      ssc_score: 90,
      status: "approved",
      is_pinned: false,
      is_high_impact: true,
      mcq: {
        q_en: "How many languages are eligible for the Sahitya Akademi Award?",
        q_hi: "साहित्य अकादमी पुरस्कार कितनी भाषाओं में दिया जाता है?",
        options: ["18", "22", "24", "26"],
        ans: 2,
        note: "22 Eighth Schedule + English + Rajasthani = 24 languages.",
      },
      created_at: now,
      updated_at: now,
    },
    {
      id: "ca_seed_exercises",
      date: dayOffset(-2),
      category: "summits",
      title_en: "Joint Military Exercises: High-Yield Partner Countries",
      title_hi: "प्रमुख संयुक्त सैन्य अभ्यास एवं सहभागी देश",
      bullets_en: [
        "Yudh Abhyas & Vajra Prahar: India–USA.",
        "Garuda Shakti & Samudra Shakti: India–Indonesia.",
        "Indra (Russia) and Dharma Guardian (Japan) appear regularly in SSC.",
      ],
      bullets_hi: [
        "युद्ध अभ्यास और वज्र प्रहार: भारत–अमेरिका।",
        "गरुड़ शक्ति व समुद्र शक्ति: भारत–इंडोनेशिया।",
        "इंद्र (रूस) व धर्म गार्जियन (जापान) नियमित SSC प्रश्न हैं।",
      ],
      static_gk_en: "Malabar Exercise: Quad (India, USA, Japan, Australia)",
      static_gk_hi: "मालाबार अभ्यास: क्वाड (भारत, अमेरिका, जापान, ऑस्ट्रेलिया)",
      source_name: "SSCZone Editorial",
      ssc_score: 91,
      status: "approved",
      is_pinned: false,
      is_high_impact: true,
      mcq: {
        q_en: "Exercise 'Garuda Shakti' is conducted between India and which country?",
        q_hi: "'गरुड़ शक्ति' सैन्य अभ्यास भारत और किस देश के बीच होता है?",
        options: ["France", "Japan", "Indonesia", "Russia"],
        ans: 2,
        note: "Garuda = France (Air); Garuda Shakti = Indonesia (Army).",
      },
      created_at: now,
      updated_at: now,
    },
    {
      id: "ca_seed_days",
      date: dayOffset(-2),
      category: "books_days",
      title_en: "Key December Observances: Maths Day to Veer Baal Diwas",
      title_hi: "दिसंबर के प्रमुख दिवस: गणित दिवस से वीर बाल दिवस",
      bullets_en: [
        "22 Dec: National Mathematics Day (Srinivasa Ramanujan).",
        "25 Dec: Good Governance Day (Atal Bihari Vajpayee).",
        "26 Dec: Veer Baal Diwas commemorated nationwide.",
      ],
      bullets_hi: [
        "22 दिसंबर: राष्ट्रीय गणित दिवस (श्रीनिवास रामानुजन)।",
        "25 दिसंबर: सुशासन दिवस (अटल बिहारी वाजपेयी)।",
        "26 दिसंबर: वीर बाल दिवस।",
      ],
      static_gk_en: "Constitution Day: 26 Nov · National Voters Day: 25 Jan",
      static_gk_hi: "संविधान दिवस: 26 नवंबर · राष्ट्रीय मतदाता दिवस: 25 जनवरी",
      source_name: "SSCZone Editorial",
      ssc_score: 88,
      status: "approved",
      is_pinned: false,
      is_high_impact: false,
      mcq: {
        q_en: "Good Governance Day in India is observed annually on:",
        q_hi: "भारत में सुशासन दिवस प्रतिवर्ष किस दिन मनाया जाता है?",
        options: ["22 Dec", "23 Dec", "25 Dec", "26 Dec"],
        ans: 2,
        note: "Birth anniversary of former PM Atal Bihari Vajpayee.",
      },
      created_at: now,
      updated_at: now,
    },
  ];
}

export async function getCaConfigAsync(): Promise<CurrentAffairsConfig> {
  const saved = await getSiteSettingAsync<Partial<CurrentAffairsConfig> | null>(CA_CONFIG_KEY, null);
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

export async function getCaCardsAsync(): Promise<CurrentAffairsCard[]> {
  const saved = await getSiteSettingAsync<CurrentAffairsCard[] | null>(CA_ITEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  return getSeedCurrentAffairs();
}

export async function saveCaCardsAsync(cards: CurrentAffairsCard[]): Promise<boolean> {
  return saveSiteSettingAsync(CA_ITEMS_KEY, cards);
}
