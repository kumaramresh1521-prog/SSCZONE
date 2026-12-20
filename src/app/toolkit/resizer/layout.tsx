import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import { EXAM_RESIZER_PRESETS } from "@/lib/exam-resizer-presets";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/toolkit/resizer", {
    title: "All Govt Exam Photo & Signature Resizers 2026 (GDS, SSC, RRB, UPSC, IBPS, NEET)",
    description:
      "Free dedicated photo & signature resizer pages for India Post GDS, SSC CGL/CHSL/GD/MTS, RRB NTPC/Group D (30–49 KB sig), UPSC Triple Signature, IBPS/SBI Thumb & Declaration, NEET UG 4×6 Postcard, JEE Main & Custom sizes.",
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

const RESIZER_HUB_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "All Govt Exam Photo & Signature Resizers 2026",
  url: "https://ssczone.com/toolkit/resizer",
  description: "Dedicated photo, signature, thumb impression, postcard, and declaration resizer tools for Indian competitive exams.",
  mainEntity: {
    "@type": "ItemList",
    itemListElement: EXAM_RESIZER_PRESETS.map((p, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: p.fullTitle,
      url: `https://ssczone.com${p.href}`,
    })),
  },
};

export default function ResizerHubLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(RESIZER_HUB_SCHEMA) }}
      />
      {children}
    </>
  );
}
