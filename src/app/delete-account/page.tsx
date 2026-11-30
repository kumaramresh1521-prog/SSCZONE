import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-store";
import DeleteAccountClient from "./DeleteAccountClient";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/delete-account", {
    title: "Delete Account & Data — SSCZone",
    description:
      "Permanently delete your SSCZone account, email profile, synced bookmarks, syllabus tracker, and test history.",
  });
}

export default function DeleteAccountPage() {
  return <DeleteAccountClient />;
}
