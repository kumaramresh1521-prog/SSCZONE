import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search SSCZone — Topics, Chapters & Exams",
  description: "Search SSCZone topics, syllabus chapters, and exams.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
