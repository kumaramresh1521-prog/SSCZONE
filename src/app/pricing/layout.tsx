import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildPageMetadata("/pricing", {
    title: "SSCZone Pass & Pricing — Exam Practice Plans",
    description:
      "SSCZone currently offers free access to syllabus-wise MCQ practice, PYQ shift papers, notes PDFs, current affairs, and vocabulary tools.",
    keywords: ["SSCZone Pricing", "SSCZone Pass", "SSC Mock Test Subscription"],
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
