import type { Metadata } from "next";
import { getVocabConfigAsync, getVocabItemsAsync } from "@/lib/vocab-store";
import VocabClient from "./VocabClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily SSC Vocabulary — Words, Idioms, OWS & Flashcards | SSCZone",
  description:
    "Interactive SSC CGL, CHSL & CPO vocabulary studio with Hindi meanings, illustrations, memory tricks, 3D flashcards, and SSC-pattern quiz.",
};

export default async function VocabPage() {
  const [config, all] = await Promise.all([getVocabConfigAsync(), getVocabItemsAsync()]);
  const active = all.filter((x) => x.active !== false);
  return <VocabClient items={active} config={config} />;
}
