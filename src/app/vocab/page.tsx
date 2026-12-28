import type { Metadata } from "next";
import {
  getVocabConfigAsync,
  getVocabItemsAsync,
  getVocabDailyQuizAsync,
  selectDailyRotatedItems,
} from "@/lib/vocab-store";
import VocabClient from "./VocabClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Daily SSC Vocabulary — Words, Idioms, OWS & Flashcards | SSCZone",
  description:
    "Interactive SSC CGL, CHSL & CPO vocabulary studio with Hindi meanings, illustrations, memory tricks, 3D flashcards, and SSC-pattern quiz.",
};

export default async function VocabPage() {
  const [config, all, allQuiz] = await Promise.all([
    getVocabConfigAsync(),
    getVocabItemsAsync(),
    getVocabDailyQuizAsync(),
  ]);
  const rotated = selectDailyRotatedItems(all, config, { mode: "auto" });
  return (
    <VocabClient
      items={rotated.items}
      config={config}
      dailyQuizItems={allQuiz.filter((x) => x && x.active !== false)}
      rotationMeta={{
        dateKey: rotated.dateKey,
        isRotated: rotated.isRotated,
        totalMaster: rotated.totalMaster,
        countsByType: rotated.countsByType,
      }}
    />
  );
}
