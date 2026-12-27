import type { Metadata } from "next";
import { getVocabItemsAsync } from "@/lib/vocab-store";
import VocabClient from "./VocabClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily SSC Vocabulary | SSCZone",
  description:
    "Repeated SSC CGL, CHSL & CPO Idioms, One Word Substitutions, and Synonyms/Antonyms with Hindi meaning.",
};

export default async function VocabPage() {
  const all = await getVocabItemsAsync();
  const active = all.filter((x) => x.active !== false);
  return <VocabClient items={active} />;
}
