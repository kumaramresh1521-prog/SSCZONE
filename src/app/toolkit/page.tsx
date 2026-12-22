import ToolkitHubClient from "@/components/ToolkitHubClient";

const TOOLKIT_FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What candidate utility tools are available on SSCZone?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "SSCZone provides free online utilities built for competitive exam candidates: 1) All Govt Exam Photo & Signature Resizer (India Post GDS, SSC, RRB, UPSC, IBPS, NEET, JEE & Custom Size), 2) SSC Age Eligibility Calculator with category relaxations and cutoff dates, 3) SSC Rank Predictor & Marks Normalizer, 4) 2000 Key Depressions Typing Test Practice, and 5) Master Syllabus Tracker.",
      },
    },
    {
      "@type": "Question",
      name: "Are SSCZone candidate tools 100% free to use?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, all SSCZone candidate utilities are completely free, require zero login or registration, and produce instant results.",
      },
    },
    {
      "@type": "Question",
      name: "Is my photo and signature uploaded to your server when using the Photo Resizer?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "No. The Photo & Signature Resizer operates 100% in-browser using HTML5 Canvas. Your photos and signatures never leave your device and are never uploaded to any external server, ensuring complete data privacy.",
      },
    },
    {
      "@type": "Question",
      name: "Does the typing practice tool follow the DEST exam pattern?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, the typing practice tool features the split-screen exam hall layout, 15-minute countdown timer, 2000 key depressions tracking, restricted backspace controls, and full/half error percentage calculation.",
      },
    },
  ],
};

const TOOLKIT_COLLECTION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "SSC Candidate Utilities & Toolkit Hub",
  description: "Comprehensive suite of free candidate tools for competitive examination aspirants.",
  url: "https://ssczone.com/toolkit",
  mainEntity: {
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "SSC Master Syllabus Tracker & OneNote Checklist",
        url: "https://ssczone.com/syllabus",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "SSC Rank Predictor & Marks Calculator",
        url: "https://ssczone.com/toolkit/rank-predictor",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "All Govt Exam Photo & Signature Resizer (GDS, SSC, RRB, UPSC, IBPS, NEET, JEE & Custom)",
        url: "https://ssczone.com/toolkit/resizer",
      },
      {
        "@type": "ListItem",
        position: 4,
        name: "SSC Typing Test 2000 Key Depressions Practice",
        url: "https://ssczone.com/typing",
      },
      {
        "@type": "ListItem",
        position: 5,
        name: "SSC Eligibility Age Calculator with Cutoff Dates",
        url: "https://ssczone.com/toolkit/age-calculator",
      },
    ],
  },
};

export default function ToolkitPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(TOOLKIT_COLLECTION_SCHEMA) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(TOOLKIT_FAQ_SCHEMA) }}
      />
      <ToolkitHubClient />
    </>
  );
}
