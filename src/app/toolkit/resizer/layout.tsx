import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/toolkit/resizer", {
    title: "All Govt Exam Photo & Signature Resizers 2026 (11 Exams)",
    description:
      "Free photo & signature resizers for India Post GDS, SSC, RRB (30–49 KB), UPSC, IBPS, NEET 4×6 postcard, JEE Main & custom KB sizes. 100% browser private.",
    keywords: [
      "Govt Exam Photo Resizer",
      "All Exam Signature Resizer Hub",
      "India Post GDS Photo Resizer",
      "SSC Signature Resizer 10 to 20 KB",
      "RRB Signature Resizer 30 to 49 KB",
      "UPSC Triple Signature Resizer",
      "IBPS Declaration Thumb Resizer",
      "NEET Postcard Photo Resizer",
    ],
  });
}

export default function ResizerHubLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
