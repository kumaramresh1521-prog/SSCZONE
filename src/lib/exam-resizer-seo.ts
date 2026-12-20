import { ExamResizerPreset } from "@/lib/exam-resizer-presets";

export function buildResizerStructuredData(preset: ExamResizerPreset) {
  const pageUrl = `https://ssczone.com${preset.href}`;
  const docSummary = preset.documents
    .map((d) => `${d.label}: ${d.widthPx}×${d.heightPx} px (${d.minKb}–${d.maxKb} KB JPG)`)
    .join("; ");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${pageUrl}#webapp`,
        name: preset.fullTitle,
        url: pageUrl,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "All (Web Browser — Android, iOS, Windows, macOS)",
        browserRequirements: "Requires JavaScript and HTML5 Canvas.",
        inLanguage: "en-IN",
        isAccessibleForFree: true,
        image: "https://ssczone.com/icon-512.png",
        publisher: {
          "@type": "Organization",
          name: "SSCZone",
          url: "https://ssczone.com",
          logo: {
            "@type": "ImageObject",
            url: "https://ssczone.com/icon-512.png",
          },
        },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
        description: preset.seoDescription,
        featureList: [
          docSummary,
          "Exact Target KB slider (-5/+5 & direct numeric input) with 12-step binary search",
          "Safe JFIF metadata padding to match minimum KB without quality loss",
          "Add Name & Date of Photo (DOP) strip generator",
          "One-tap Clean White Paper & Dark Ink boost for mobile signature/document scans",
          "Interactive drag-to-pan, zoom, rotate, flip, and guide overlay",
          "100% client-side browser processing with zero server upload and zero watermark",
        ],
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ssczone.com" },
          { "@type": "ListItem", position: 2, name: "Candidate Toolkit", item: "https://ssczone.com/toolkit" },
          { "@type": "ListItem", position: 3, name: "All Exam Resizers", item: "https://ssczone.com/toolkit/resizer" },
          { "@type": "ListItem", position: 4, name: preset.fullTitle, item: pageUrl },
        ],
      },
      {
        "@type": "HowTo",
        "@id": `${pageUrl}#howto`,
        name: `How to Resize ${preset.name} Photo & Signature Online`,
        description: preset.heroSummary,
        totalTime: "PT1M",
        tool: [{ "@type": "HowToTool", name: `SSCZone ${preset.fullTitle}` }],
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: `Choose your ${preset.name} document type`,
            text: `Select from ${preset.documents.map((d) => `${d.label} (${d.widthPx}×${d.heightPx} px, ${d.minKb}–${d.maxKb} KB)`).join(", ")}.`,
            url: pageUrl,
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Upload, align, and enhance",
            text: "Upload your JPG, PNG, or WebP file privately inside your browser. Adjust crop/zoom/rotation and apply Clean White Paper & Dark Ink Boost for phone camera scans.",
            url: pageUrl,
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Set exact target KB and download JPG",
            text: "Use the Target File Size slider, −5/+5 buttons, or Quick Set chips to match the allowed KB limit and download your compliant JPG file.",
            url: pageUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: preset.faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
}
