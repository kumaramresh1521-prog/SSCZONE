import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/english", {
    title: "SSCZone English Studio — Daily Vocabulary, Editorial RC & Hindi Meaning",
    description:
      "Free daily English hub for SSC, Bank & UPSC: vocabulary with Hindi meaning & Hinglish tricks, interactive editorial RC passages, idioms, OWS, grammar & PYQs.",
    keywords: [
      "Daily Vocabulary with Hindi Meaning",
      "SSC English Preparation Free",
      "Daily Reading Comprehension Passage",
      "Editorial Vocabulary SSC Bank",
      "Idioms and Phrases SSC CGL",
      "One Word Substitution List SSC",
      "SSC English Practice Questions",
      "Bilingual English Quiz SSC",
    ],
  });
}

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
