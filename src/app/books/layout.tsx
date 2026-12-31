import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/books", {
    title: "Best SSC Books & Free PDF Notes — CGL, CHSL, CPO, MTS",
    description:
      "Curated reference books and free chapter-wise PDF notes for SSC CGL, CHSL, CPO, MTS & Railways preparation across Maths, English, Reasoning & GK.",
    keywords: [
      "Best SSC CGL Books",
      "SSC Books PDF",
      "SSC Maths English Reasoning Books",
      "SSCZone Books Library",
    ],
  });
}

export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
