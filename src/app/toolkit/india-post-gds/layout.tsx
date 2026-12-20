import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import { getPresetById } from "@/lib/exam-resizer-presets";
import { buildResizerStructuredData } from "@/lib/exam-resizer-seo";

const gdsPreset = getPresetById("india-post-gds")!;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/toolkit/india-post-gds", {
    title: gdsPreset.seoTitle,
    description: gdsPreset.seoDescription,
    keywords: gdsPreset.keywords,
  });
}

const GDS_STRUCTURED_DATA = buildResizerStructuredData(gdsPreset);

export default function IndiaPostGdsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(GDS_STRUCTURED_DATA) }}
      />
      {children}
    </>
  );
}
