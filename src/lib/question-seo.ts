import type { Metadata } from "next";
import { resolveAssetUrl } from "./utils";

export function slugifyText(text: string, maxLength: number = 60): string {
  if (!text) return "";
  let clean = text
    .replace(/^DIRECTIONS:[^\n]*\n+/i, "")
    .replace(/^PASSAGE:[\s\S]*?\n\nQUESTION:\s*/i, "")
    .replace(/^QUESTION:\s*/i, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  
  if (clean.length > maxLength) {
    clean = clean.substring(0, maxLength).replace(/-[^-]*$/, "");
  }
  return clean || "question";
}

export function parseQuestionSlug(param: string): { id: number; slug: string; isPyq: boolean } {
  // Check for PYQ prefix: pyq-1234-slug or pq-1234-slug
  const pyqMatch = param.match(/^(?:pyq|pq)-(\d+)(?:-(.*))?$/i);
  if (pyqMatch) {
    return { id: parseInt(pyqMatch[1], 10), slug: pyqMatch[2] || "", isPyq: true };
  }

  // Standard question: 1234-slug or 1234
  const match = param.match(/^(\d+)(?:-(.*))?$/);
  if (!match) {
    const numeric = parseInt(param, 10);
    return { id: isNaN(numeric) ? 0 : numeric, slug: "", isPyq: false };
  }
  return { id: parseInt(match[1], 10), slug: match[2] || "", isPyq: false };
}

export function getQuestionCanonicalPath(id: number, text?: string): string {
  const slug = text ? slugifyText(text) : "";
  return slug ? `/question/${id}-${slug}` : `/question/${id}`;
}

export function getPyqQuestionCanonicalPath(id: number, text?: string): string {
  const slug = text ? slugifyText(text) : "";
  return slug ? `/question/pyq-${id}-${slug}` : `/question/pyq-${id}`;
}

export function extractCleanQuestionPrompt(fullText: string): string {
  if (!fullText) return "";
  const qMatch = fullText.match(/(?:QUESTION|Q)\s*:\s*([\s\S]+)$/i);
  if (qMatch) {
    return qMatch[1].trim();
  }
  return fullText.replace(/^DIRECTIONS:[\s\S]*?\n\n/i, "").trim();
}

export function cleanExamTag(tag?: string | null): string {
  if (!tag) return "";
  let clean = tag.trim();
  // Strip outer wrapping brackets if entire string is wrapped: e.g. (SSC ...) -> SSC ...
  while (clean.startsWith("(") && clean.endsWith(")")) {
    clean = clean.substring(1, clean.length - 1).trim();
  }
  return clean;
}

export function buildQuestionMetadata(
  question: any,
  fullUrl: string,
  topicTitle?: string,
  examTitle?: string,
  isPyqPaper?: boolean,
  paperTitle?: string
): Metadata {
  const rawPrompt = extractCleanQuestionPrompt(question.question_text || "");
  const cleanPrompt = (rawPrompt.replace(/\s+/g, " ").trim()) || (question.image_url ? `Figure Question #${question.id}` : `SSC Question #${question.id}`);
  
  const pyqTag = paperTitle ? paperTitle : cleanExamTag(question.exam_tag);

  let titleString: string;
  let description: string;

  if (isPyqPaper || paperTitle) {
    titleString = `${cleanPrompt.slice(0, 42).trim()}... — ${pyqTag} Q&A`;
    description = `PYQ Solution [${pyqTag}]: Read verified answer and step-by-step explanation for: "${cleanPrompt.slice(0, 130)}...". Practice thousands of SSC previous year questions online on SSCZone.`;
  } else if (pyqTag) {
    titleString = `${cleanPrompt.slice(0, 42).trim()}... — ${pyqTag}`;
    description = `PYQ [${pyqTag}]: Read verified answer and step-by-step explanation for: "${cleanPrompt.slice(0, 130)}...". Practice thousands of SSC previous year questions online on SSCZone.`;
  } else {
    const contextName = topicTitle ? `${topicTitle}` : "SSC MCQ";
    titleString = `${cleanPrompt.slice(0, 45).trim()}... — ${contextName}`;
    description = `Read verified answer and detailed explanation for: "${cleanPrompt.slice(0, 140)}...". Practice thousands of syllabus-wise SSC MCQs online for free on SSCZone.`;
  }

  const resolvedImg = question.image_url ? resolveAssetUrl(question.image_url) : null;
  const ogImages = resolvedImg
    ? [{ url: resolvedImg, width: 800, height: 600, alt: titleString }]
    : [{ url: "https://ssczone.com/og-banner.png", width: 1200, height: 630, alt: "SSCZone — SSC PYQs & Practice" }];

  return {
    title: {
      absolute: titleString,
    },
    description,
    keywords: (isPyqPaper || pyqTag)
      ? [pyqTag, "SSC PYQ", "Previous Year Question", topicTitle || "SSC Exam", "Answer Key", "SSC Solution", "SSCZone"]
      : [topicTitle || "SSC Exam", examTitle || "SSC", "Question and Answer", "SSC Mock Test", "SSC Practice", "SSCZone"],
    alternates: {
      canonical: fullUrl,
    },
    openGraph: {
      title: titleString,
      description,
      url: fullUrl,
      type: "article",
      siteName: "SSCZone",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: titleString,
      description,
      images: resolvedImg ? [resolvedImg] : ["https://ssczone.com/og-banner.png"],
    },
  };
}

export function generateQuestionJsonLd(
  question: any,
  fullUrl: string,
  topicTitle?: string,
  examTitle?: string,
  isPyqPaper?: boolean,
  paperTitle?: string,
  paperId?: number,
  options?: { paperSlug?: string; topicSlug?: string }
) {
  const rawPrompt = extractCleanQuestionPrompt(question.question_text || "");
  const cleanPrompt = (rawPrompt.replace(/\s+/g, " ").trim()) || (question.image_url ? `Figure Question #${question.id}` : `SSC Question #${question.id}`);
  const explanation = question.explanation || `Option (${question.correct_answer}) is the correct answer.`;
  const pyqTag = paperTitle ? paperTitle : cleanExamTag(question.exam_tag);

  const optionsMap: Record<string, string> = {
    A: question.option_a || "",
    B: question.option_b || "",
    C: question.option_c || "",
    D: question.option_d || "",
  };

  const correctLetter = (question.correct_answer || "A").toUpperCase();
  const correctText = optionsMap[correctLetter] || "";
  const resolvedQuestionImg = question.image_url ? resolveAssetUrl(question.image_url) : null;
  const correctOptImg = question[`option_${correctLetter.toLowerCase()}_image_url`];
  const resolvedCorrectOptImg = correctOptImg ? resolveAssetUrl(correctOptImg) : null;

  const pageName = (isPyqPaper || pyqTag)
    ? `${cleanPrompt} — ${pyqTag} Solution`
    : `${cleanPrompt} — ${topicTitle || "SSC Exam"} Solution`;

  const breadcrumbsList = isPyqPaper
    ? [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://ssczone.com",
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "PYQ Shift Papers",
          "item": "https://ssczone.com/papers",
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": paperTitle || "Shift Paper",
          "item": options?.paperSlug
            ? `https://ssczone.com/take-test/${options.paperSlug}`
            : (paperId ? `https://ssczone.com/take-test/${paperId}` : "https://ssczone.com/papers"),
        },
        {
          "@type": "ListItem",
          "position": 4,
          "name": `Question #${question.question_number || question.id}`,
          "item": fullUrl,
        },
      ]
    : [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://ssczone.com",
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": examTitle || "SSC Exams",
          "item": "https://ssczone.com/exams",
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": pyqTag ? `${pyqTag} (PYQ)` : (topicTitle || "Practice"),
          "item": pyqTag
            ? "https://ssczone.com/papers"
            : (options?.topicSlug
              ? `https://ssczone.com/practice/${options.topicSlug}`
              : (question.topic_id ? `https://ssczone.com/practice/${question.topic_id}` : "https://ssczone.com")),
        },
        {
          "@type": "ListItem",
          "position": 4,
          "name": `Question #${question.id}`,
          "item": fullUrl,
        },
      ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "QAPage",
        "@id": `${fullUrl}#qapage`,
        "url": fullUrl,
        "name": pageName,
        "mainEntity": {
          "@type": "Question",
          "name": cleanPrompt,
          "text": question.question_text || "Solve the figure pattern in the question image.",
          "answerCount": 4,
          ...(resolvedQuestionImg ? { "image": [resolvedQuestionImg] } : {}),
          "suggestedAnswer": Object.entries(optionsMap).map(([key, val]) => {
            const optImg = question[`option_${key.toLowerCase()}_image_url`];
            const resolvedOptImg = optImg ? resolveAssetUrl(optImg) : null;
            return {
              "@type": "Answer",
              "text": `(${key}) ${val || "Figure"}`,
              ...(resolvedOptImg ? { "image": [resolvedOptImg] } : {}),
            };
          }),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": `Correct Answer: (${correctLetter}) ${correctText || "Correct Figure"}\n\nExplanation: ${explanation}`,
            ...(resolvedCorrectOptImg ? { "image": [resolvedCorrectOptImg] } : {}),
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${fullUrl}#breadcrumb`,
        "itemListElement": breadcrumbsList,
      },
    ],
  };
}
