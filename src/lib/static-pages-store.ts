import { getSiteSettingAsync, saveSiteSettingAsync } from "./site-settings";

export interface AboutPageConfig {
  badgeText: string;
  heading: string;
  subheading: string;
  missionTitle: string;
  missionParagraph1: string;
  missionParagraph2: string;
  whyTrustTitle: string;
  feature1Title: string;
  feature1Desc: string;
  feature2Title: string;
  feature2Desc: string;
  feature3Title: string;
  feature3Desc: string;
  ctaTitle: string;
  ctaSubtitle: string;
}

export interface ContactPageConfig {
  badgeText: string;
  heading: string;
  subheading: string;
  supportEmail: string;
  telegramUrl: string;
  telegramHandle: string;
  phone: string;
  workingHours: string;
  officeAddress: string;
  responseTime: string;
}

export interface PolicyPageConfig {
  heading: string;
  lastUpdated: string;
  contentHtml: string;
}

export interface TopDisclaimerConfig {
  enabled: boolean;
  badgeText: string;
  text: string;
}

export interface StaticPagesConfig {
  about: AboutPageConfig;
  contact: ContactPageConfig;
  privacy: PolicyPageConfig;
  terms: PolicyPageConfig;
  refund: PolicyPageConfig;
  topDisclaimer: TopDisclaimerConfig;
}

export const DEFAULT_STATIC_PAGES_CONFIG: StaticPagesConfig = {
  about: {
    badgeText: "Empowering Aspirants Across India",
    heading: "About SSCZone",
    subheading: "India's dedicated platform for syllabus-wise MCQ practice, standard book questions, and real exam test series.",
    missionTitle: "Our Mission",
    missionParagraph1: "SSCZone was built with a simple goal: To make competitive exam preparation systematic, targeted, and affordable for every student. Instead of random practice questions, we structure every single MCQ strictly according to exam syllabi for SSC, UPSC, State PSCs, and Railway Recruitment Boards.",
    missionParagraph2: "Whether you are preparing for SSC CGL, CHSL, MTS, CPO, RRB NTPC, or UPSC CSAT, SSCZone enables you to complete your preparation chapter-by-chapter with instant answer explanations and previous year question (PYQ) test papers.",
    whyTrustTitle: "Why Aspirants Trust SSCZone",
    feature1Title: "Strict Syllabus Alignment",
    feature1Desc: "Every topic is mapped directly to published exam syllabi, ensuring zero wasted time on out-of-syllabus questions.",
    feature2Title: "Standard Reference Books",
    feature2Desc: "Curated MCQs inspired by standard reference textbooks and previous year question banks.",
    feature3Title: "Detailed Explanations",
    feature3Desc: "Step-by-step solutions and explanations for every question to build conceptual clarity.",
    ctaTitle: "Ready to start your exam preparation?",
    ctaSubtitle: "Explore our syllabus-wise practice modules and attempt previous year papers today.",
  },
  contact: {
    badgeText: "We're Here to Help",
    heading: "Contact SSCZone Support",
    subheading: "Have questions about subscription plans, test series, or syllabus content? Reach out to us.",
    supportEmail: "support@ssczone.com",
    telegramUrl: "https://t.me/ssczone",
    telegramHandle: "@ssczone",
    phone: "+91 98765 43210",
    workingHours: "Monday to Saturday (9:00 AM – 7:00 PM IST)",
    officeAddress: "SSCZone Educational Technologies, New Delhi, India",
    responseTime: "Within 24 Hours",
  },
  privacy: {
    heading: "Privacy Policy",
    lastUpdated: "November 2026",
    contentHtml: `<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">1. Introduction</h2>
  <p>Welcome to <b>SSCZone</b> ("we", "our", "us"). We value your trust and are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website <b>ssczone.com</b> or use the <b>SSCZone Android Mobile Application</b> (<code>com.ssczone.app</code>).</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">2. Information We Collect</h2>
  <ul class="list-disc pl-5 space-y-1">
    <li><b>Account Identification (Optional):</b> Email address and optional profile details when you choose to sign in or create an account for cloud sync. You can also practice in Guest mode without creating an account.</li>
    <li><b>Study Progress &amp; Activity:</b> Test attempt scores, bookmarked questions, syllabus tracker progress, and study activity synced via Supabase for signed-in users, or stored locally on your device.</li>
    <li><b>Local Device Storage (Mobile App):</b> Cached previous year papers, offline study notes, app preferences, and focus timer sessions stored locally using device storage (AsyncStorage) so offline study works seamlessly.</li>
    <li><b>Website Payment Information:</b> Optional web subscription transactions on ssczone.com are processed securely via Razorpay payment gateway (we never store card or UPI credentials on our servers).</li>
  </ul>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">3. How We Use Your Data</h2>
  <p>We use collected information solely to authenticate optional cloud accounts, deliver SSC exam practice content and syllabus tracking, synchronize your test progress across devices, respond to support emails (<b>support@ssczone.com</b>), and maintain platform reliability. We do not sell your personal data to third parties.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">4. Data Security &amp; Third-Party Services</h2>
  <p>All network traffic is encrypted via HTTPS/TLS. Cloud accounts and synced progress use Supabase authentication and database safeguards, and static study assets are delivered over Cloudflare CDN.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">5. Account &amp; Data Deletion Rights</h2>
  <p>You can permanently delete your SSCZone account and all synced cloud data anytime directly inside the Android app (<b>Account → Delete Account</b>), online at <a href="https://ssczone.com/delete-account" class="text-blue-600 underline font-semibold">ssczone.com/delete-account</a>, or by emailing <b>support@ssczone.com</b> from your registered email address.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">6. Educational Disclaimer</h2>
  <p>SSCZone is an independent educational study app and is <b>not affiliated with, authorized, or endorsed by the Staff Selection Commission (SSC) or the Government of India</b>. Previous year papers and syllabus references are compiled purely for student practice based on publicly available examination patterns.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">7. Contact Us</h2>
  <p>If you have any questions about this Privacy Policy or your personal data, please email us at <b>support@ssczone.com</b>.</p>
</div>`,
  },
  terms: {
    heading: "Terms & Conditions",
    lastUpdated: "November 2026",
    contentHtml: `<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">1. Terms of Use</h2>
  <p>By accessing or using <b>SSCZone</b> (website or Android application), you agree to comply with and be bound by these Terms and Conditions. If you do not agree with any part of these terms, you should discontinue using the service.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">2. Independent Educational Portal Disclaimer</h2>
  <p>SSCZone is an independent exam preparation platform. We are not affiliated with, endorsed by, or officially connected with the Staff Selection Commission (SSC), Government of India, or any government recruiting body. For official notifications and admit cards, always refer to <b>ssc.gov.in</b>.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">3. Intellectual Property</h2>
  <p>Original solution explanations, UI designs, notes compilation, graphics, and software code on SSCZone are the intellectual property of SSCZone Educational Technologies.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">4. User Accounts &amp; Fair Use</h2>
  <p>Users are responsible for maintaining confidentiality of account credentials. Unauthorized automated scraping or abuse of platform APIs is prohibited. You may delete your account anytime at <b>ssczone.com/delete-account</b> or inside the app.</p>
</div>`,
  },
  refund: {
    heading: "Refund & Cancellation Policy",
    lastUpdated: "January 2026",
    contentHtml: `<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">1. Digital Subscriptions</h2>
  <p>SSCZone provides instant digital access to practice questions, solution explanations, and test series. Due to the digital nature of the content, purchases are non-refundable once content access is granted.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">2. Double Deduction / Payment Errors</h2>
  <p>In case of double payment deduction due to a technical error during Razorpay checkout, the extra amount will be refunded automatically to your original payment method within 5–7 business days.</p>
</div>
<div>
  <h2 class="text-lg font-bold text-gray-900 mb-2">3. Refund Requests</h2>
  <p>For payment queries or double charge issues, please contact us at <b>support@ssczone.com</b> with your order ID and payment reference number.</p>
</div>`,
  },
  topDisclaimer: {
    enabled: true,
    badgeText: "Disclaimer",
    text: "This website & app is an independent educational portal and is NOT affiliated with, authorized, endorsed by, or in any way officially connected with the Staff Selection Commission (SSC), Government of India, or any government entity.",
  },
};

const SITE_SETTING_KEY = "static_pages_config";

export async function getStaticPagesConfigAsync(): Promise<StaticPagesConfig> {
  const result = await getSiteSettingAsync<StaticPagesConfig>(SITE_SETTING_KEY, DEFAULT_STATIC_PAGES_CONFIG);
  return {
    ...DEFAULT_STATIC_PAGES_CONFIG,
    ...(result || {}),
    about: { ...DEFAULT_STATIC_PAGES_CONFIG.about, ...(result?.about || {}) },
    contact: { ...DEFAULT_STATIC_PAGES_CONFIG.contact, ...(result?.contact || {}) },
    privacy: { ...DEFAULT_STATIC_PAGES_CONFIG.privacy, ...(result?.privacy || {}) },
    terms: { ...DEFAULT_STATIC_PAGES_CONFIG.terms, ...(result?.terms || {}) },
    refund: { ...DEFAULT_STATIC_PAGES_CONFIG.refund, ...(result?.refund || {}) },
    topDisclaimer: {
      ...DEFAULT_STATIC_PAGES_CONFIG.topDisclaimer,
      ...(result?.topDisclaimer || {}),
      enabled:
        result?.topDisclaimer?.enabled !== undefined
          ? Boolean(result.topDisclaimer.enabled)
          : DEFAULT_STATIC_PAGES_CONFIG.topDisclaimer.enabled,
    },
  };
}

export async function saveStaticPagesConfigAsync(config: StaticPagesConfig): Promise<boolean> {
  return await saveSiteSettingAsync<StaticPagesConfig>(SITE_SETTING_KEY, config);
}
