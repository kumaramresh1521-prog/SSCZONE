import ResizerHubClient from "@/components/ResizerHubClient";
import { EXAM_RESIZER_PRESETS } from "@/lib/exam-resizer-presets";

const RESIZER_HUB_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "All Govt Exam Photo & Signature Resizers 2026",
  url: "https://ssczone.com/toolkit/resizer",
  description:
    "Dedicated photo, signature, thumb impression, postcard, and declaration resizer tools for Indian competitive exams.",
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

export default function ResizerHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(RESIZER_HUB_SCHEMA) }}
      />
      <ResizerHubClient />
    </>
  );
}
