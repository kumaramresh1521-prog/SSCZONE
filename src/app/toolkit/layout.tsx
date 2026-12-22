import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/toolkit", {
    title: "SSC Candidate Toolkit & Free Exam Utilities Hub 2026 | SSCZone",
    description:
      "Free tools for SSC, GDS, RRB, UPSC, IBPS, NEET & JEE: Photo & Signature Resizer, Age Calculator, Rank Predictor, Typing Practice & Syllabus Tracker.",
    keywords: [
      "SSC Candidate Toolkit",
      "SSC Exam Utilities Hub",
      "All Govt Exam Photo Resizer",
      "SSC Signature Resizer 10 to 20 kb",
      "SSC Age Calculator Cutoff Date",
      "SSC Rank Predictor 2026",
      "SSC Typing Test 2000 Key Depressions",
      "Free SSC Tools for Aspirants",
      "SSC CGL Application Tools",
    ],
  });
}

export default function ToolkitLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
