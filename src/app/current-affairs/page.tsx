import type { Metadata } from "next";
import { getCaCardsAsync, getCaConfigAsync } from "@/lib/current-affairs-store";
import CurrentAffairsClient from "./CurrentAffairsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily Current Affairs Capsules & Quiz | SSCZone",
  description:
    "Exam-focused daily current affairs in 3 crisp bullets with Static GK, 1-tap MCQs, calendar archive, and SSC +2/-0.5 quiz.",
};

export default async function CurrentAffairsPage() {
  const [config, allCards] = await Promise.all([getCaConfigAsync(), getCaCardsAsync()]);
  const enabledCats = new Set(config.categories.filter((c) => c.active).map((c) => c.id));
  const approved = allCards
    .filter((c) => c.status === "approved" && enabledCats.has(c.category))
    .sort((a, b) => {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
        return Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
      }
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

  const countsByDate: Record<string, number> = {};
  for (const c of approved) {
    const k = String(c.date || "").slice(0, 10);
    if (k) countsByDate[k] = (countsByDate[k] || 0) + 1;
  }

  return (
    <CurrentAffairsClient
      initialConfig={config}
      initialCards={approved}
      initialCountsByDate={countsByDate}
    />
  );
}
