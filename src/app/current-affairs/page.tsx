import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import { getCaCardsAsync, getCaConfigAsync } from "@/lib/current-affairs-store";
import CurrentAffairsClient from "./CurrentAffairsClient";
import AdBannerSlot from "@/components/AdBannerSlot";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/current-affairs", {
    title: "Daily Current Affairs & Quiz (EN/HI) — SSC CGL, CHSL & CPO",
    description:
      "Daily exam-focused current affairs in crisp bilingual bullets with Static GK, 1-tap MCQs, calendar archive, and SSC +2/-0.5 practice quiz.",
    keywords: [
      "Daily Current Affairs SSC",
      "SSC CGL Current Affairs 2026",
      "Current Affairs in Hindi and English",
      "Daily Current Affairs Quiz",
      "PIB RBI Current Affairs for SSC",
    ],
  });
}

export default async function CurrentAffairsPage() {
  const [config, allCards] = await Promise.all([
    getCaConfigAsync({ fresh: true }),
    getCaCardsAsync({ fresh: true }),
  ]);
  const enabledCats = new Set(config.categories.filter((c) => c.active).map((c) => c.id));
  const approved = allCards
    .filter((c) => c.status === "approved" && enabledCats.has(c.category))
    .sort((a, b) => {
      const dCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dCmp !== 0) return dCmp;
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
        return Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
      }
      const sCmp = Number(b.ssc_score || 0) - Number(a.ssc_score || 0);
      if (sCmp !== 0) return sCmp;
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });

  const countsByDate: Record<string, number> = {};
  for (const c of approved) {
    const k = String(c.date || "").slice(0, 10);
    if (k) countsByDate[k] = (countsByDate[k] || 0) + 1;
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "Current Affairs", item: "https://ssczone.com/current-affairs" },
        ],
      },
      {
        "@type": "CollectionPage",
        name: "Daily Current Affairs & Quiz for SSC Exams",
        url: "https://ssczone.com/current-affairs",
        inLanguage: "en-IN",
        description:
          "Verified daily current affairs with bilingual summaries, Static GK facts, and SSC-pattern MCQs.",
      },
      {
        "@type": "ItemList",
        name: "Latest Current Affairs Headlines",
        itemListElement: approved.slice(0, 12).map((card, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: card.title_en,
          description: card.bullets_en?.[0] || card.title_en,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <CurrentAffairsClient
        initialConfig={config}
        initialCards={approved}
        initialCountsByDate={countsByDate}
      />
      <div className="mx-auto max-w-5xl px-4 pb-8">
        <AdBannerSlot slotKey="ca_bottom" />
      </div>
    </>
  );
}
