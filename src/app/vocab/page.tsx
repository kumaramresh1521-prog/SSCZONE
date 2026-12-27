import type { Metadata } from "next";
import { getSiteSettingAsync } from "@/lib/site-settings";
import VocabClient, { type VocabItem } from "./VocabClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily SSC Vocab Capsule | SSCZone",
  description:
    "Repeated SSC CGL, CHSL & CPO Idioms, One Word Substitutions, and Synonyms/Antonyms with Hindi meaning.",
};

const SEED_VOCAB: VocabItem[] = [
  {
    id: "v_1",
    type: "idiom",
    term: "Once in a blue moon",
    meaning_en: "Very rarely; almost never.",
    meaning_hi: "बहुत कभी-कभार / ईद का चाँद होना।",
    example: "He visits his hometown once in a blue moon.",
  },
  {
    id: "v_2",
    type: "idiom",
    term: "Break the ice",
    meaning_en: "Initiate conversation in a tense or awkward setting.",
    meaning_hi: "चुप्पी तोड़ना / बातचीत शुरू करना।",
    example: "A warm joke helped break the ice in the interview room.",
  },
  {
    id: "v_3",
    type: "ows",
    term: "Philanthropist",
    meaning_en: "A person who loves humanity and helps others generously.",
    meaning_hi: "परोपकारी / मानव-प्रेमी।",
    extra: "Antonym: Misanthrope (मानव-द्वेषी)",
  },
  {
    id: "v_4",
    type: "ows",
    term: "Omnipresent",
    meaning_en: "Present everywhere at the same time.",
    meaning_hi: "सर्वव्यापी।",
    extra: "Related: Omniscient (सर्वज्ञ), Omnipotent (सर्वशक्तिमान)",
  },
  {
    id: "v_5",
    type: "syn_ant",
    term: "Pragmatic",
    meaning_en: "Practical and sensible rather than idealistic.",
    meaning_hi: "व्यावहारिक।",
    extra: "Syn: Practical, Realistic · Ant: Idealistic, Impractical",
  },
  {
    id: "v_6",
    type: "syn_ant",
    term: "Ephemeral",
    meaning_en: "Lasting for a very short time.",
    meaning_hi: "क्षणभंगुर / अल्पकालिक।",
    extra: "Syn: Transient, Fleeting · Ant: Permanent, Eternal",
  },
];

export default async function VocabPage() {
  const remote = await getSiteSettingAsync<VocabItem[] | null>("vocab_capsules", null);
  const items = Array.isArray(remote) && remote.length > 0 ? remote : SEED_VOCAB;
  return <VocabClient items={items} />;
}
