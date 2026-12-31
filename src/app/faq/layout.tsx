import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/faq", {
    title: "Frequently Asked Questions (FAQ) — SSCZone Help",
    description:
      "Answers to common questions about SSCZone syllabus-wise MCQ practice, previous year shift papers, daily quizzes, accounts, and payments.",
    keywords: ["SSCZone FAQ", "SSC Exam Practice Help", "SSC Mock Test FAQ"],
  });
}

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
