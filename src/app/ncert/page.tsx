import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import { getSiteSettingAsync } from "@/lib/site-settings";
import NcertClient, { type NcertBookItem, type NcertMcqItem } from "./NcertClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/ncert", {
    title: "NCERT Books & MCQs for SSC — Class 6–12 Foundation Guides",
    description:
      "SSC Foundation NCERT Class 6–12 summary guides and chapter-wise practice MCQs for History, Polity, Geography & Science.",
    keywords: [
      "NCERT Books for SSC",
      "NCERT MCQs for SSC CGL",
      "Class 6 to 12 NCERT Notes SSC",
      "SSC GS Foundation NCERT",
    ],
  });
}

const SEED_BOOKS: NcertBookItem[] = [
  {
    id: "nb_6_hist",
    classLevel: 6,
    subject: "History",
    title: "Our Pasts – I (Ancient India)",
    chapters: 11,
    summary: "Indus Valley Civilization, Vedic Age, Buddhism, Jainism, Mauryan & Gupta Empires.",
  },
  {
    id: "nb_8_geo",
    classLevel: 8,
    subject: "Geography",
    title: "Resources and Development",
    chapters: 6,
    summary: "Soil types, minerals, agriculture, industries, and human resources.",
  },
  {
    id: "nb_10_sci",
    classLevel: 10,
    subject: "Science",
    title: "Class X Science (Core SSC PYQ Base)",
    chapters: 13,
    summary: "Chemical reactions, acids/bases, metals, electricity, light reflection & life processes.",
  },
  {
    id: "nb_11_pol",
    classLevel: 11,
    subject: "Polity",
    title: "Indian Constitution at Work",
    chapters: 10,
    summary: "Fundamental Rights, DPSPs, Parliament, Judiciary, Federalism & Amendments.",
  },
];

const SEED_MCQS: NcertMcqItem[] = [
  {
    id: "nm_1",
    classLevel: 6,
    subject: "History",
    question: "Which Indus Valley site is famous for the Great Bath?",
    options: ["Harappa", "Mohenjo-daro", "Lothal", "Kalibangan"],
    ans: 1,
    explanation: "The Great Bath was discovered at Mohenjo-daro (modern-day Sindh, Pakistan).",
  },
  {
    id: "nm_2",
    classLevel: 10,
    subject: "Science",
    question: "What is the SI unit of electrical resistance?",
    options: ["Volt", "Ampere", "Ohm", "Watt"],
    ans: 2,
    explanation: "Electrical resistance is measured in Ohms (Ω), from Ohm's Law V = IR.",
  },
  {
    id: "nm_3",
    classLevel: 11,
    subject: "Polity",
    question: "Which Part of the Indian Constitution contains Fundamental Rights?",
    options: ["Part II", "Part III", "Part IV", "Part IV-A"],
    ans: 1,
    explanation: "Part III (Articles 12–35) guarantees Fundamental Rights.",
  },
];

export default async function NcertPage() {
  const remote = await getSiteSettingAsync<{
    books?: NcertBookItem[];
    mcqs?: NcertMcqItem[];
  } | null>("ncert_resources", null);

  const books = Array.isArray(remote?.books) && remote.books.length > 0 ? remote.books : SEED_BOOKS;
  const mcqs = Array.isArray(remote?.mcqs) && remote.mcqs.length > 0 ? remote.mcqs : SEED_MCQS;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "NCERT Books & MCQs", item: "https://ssczone.com/ncert" },
        ],
      },
      {
        "@type": "CollectionPage",
        name: "NCERT Books & MCQs for SSC Foundation",
        url: "https://ssczone.com/ncert",
        inLanguage: "en-IN",
        description:
          "Class 6–12 NCERT summaries and chapter-wise SSC GS practice MCQs.",
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <NcertClient books={books} mcqs={mcqs} />
    </>
  );
}
