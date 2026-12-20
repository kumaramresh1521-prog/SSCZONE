"use client";

import ExamResizerStudio from "@/components/ExamResizerStudio";

interface IndiaPostGdsResizerProps {
  guideHtml: string | null;
  guideBadge?: string;
}

export default function IndiaPostGdsResizer({ guideHtml, guideBadge }: IndiaPostGdsResizerProps) {
  return <ExamResizerStudio presetId="india-post-gds" guideHtml={guideHtml} guideBadge={guideBadge} />;
}
