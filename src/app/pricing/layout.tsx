import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/pricing", {
    title: "SSCZone Pass & Pricing — Exam Practice Plans",
    description:
      "Compare SSCZone exam preparation plans for full access to syllabus-wise MCQ practice, PYQ shift papers, and performance analytics.",
    keywords: ["SSCZone Pricing", "SSCZone Pass", "SSC Mock Test Subscription"],
  });
}

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
