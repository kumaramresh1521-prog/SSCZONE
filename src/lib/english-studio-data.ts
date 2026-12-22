export interface BilingualSentence {
  en: string;
  hi: string;
}

export interface VocabWord {
  id: string;
  word: string;
  slug?: string;
  pos: "Noun" | "Verb" | "Adjective" | "Adverb";
  pronunciationHi: string;
  ipa: string;
  hindiMeaning: string;
  definition: string;
  hinglishTrick: string;
  synonyms: string[];
  antonyms: string[];
  example: string;
  examplesBilingual?: BilingualSentence[];
  usageNote?: string;
  wordFamily?: string[];
  imageUrl?: string;
  dateLabel?: string; // Optional YYYY-MM-DD for admin-published daily words
  examTag: string;
  dayGroup: number; // 0 = Today, 1..6 = Previous 6 days
}

export function getWordSlug(word: string): string {
  return word
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const WORD_DICTIONARY_EXTRAS: Record<
  string,
  {
    imageUrl?: string;
    examplesBilingual: BilingualSentence[];
    usageNote: string;
    wordFamily: string[];
  }
> = {
  abate: {
    imageUrl: "/images/english/abate.jpg",
    examplesBilingual: [
      { en: "The monsoon winds began to abate by evening, allowing flights to resume.", hi: "शाम तक मानसूनी हवाएँ शांत होने लगीं, जिससे उड़ानें दोबारा शुरू हो सकीं।" },
      { en: "Public anger did not abate even after the committee released its first report.", hi: "समिति की पहली रिपोर्ट आने के बाद भी जनता का गुस्सा कम नहीं हुआ।" },
      { en: "Strict emission checks may gradually abate urban air pollution.", hi: "सख्त प्रदूषण जाँच से शहरी वायु प्रदूषण धीरे-धीरे कम हो सकता है।" },
    ],
    usageNote: "Often used in formal editorials with storms, pain, anger, noise, pollution, or intensity. Do not confuse with 'abet' (to encourage someone to commit a crime).",
    wordFamily: ["Abatement (Noun)", "Unabated (Adj)", "Abates / Abated (Verb)"],
  },
  ubiquitous: {
    imageUrl: "/images/english/ubiquitous.jpg",
    examplesBilingual: [
      { en: "QR-code digital payments have become ubiquitous across small towns in India.", hi: "भारत के छोटे शहरों में QR-कोड डिजिटल भुगतान अब हर जगह मौजूद हो गया है।" },
      { en: "Smartphones are now ubiquitous in classrooms, libraries, and railway stations.", hi: "स्मार्टफोन अब कक्षाओं, पुस्तकालयों और रेलवे स्टेशनों पर सर्वव्यापी हो चुके हैं।" },
      { en: "During exam season, mock-test posters appear ubiquitous near coaching hubs.", hi: "परीक्षा के समय कोचिंग क्षेत्रों में मॉक-टेस्ट पोस्टर हर तरफ दिखाई देते हैं।" },
    ],
    usageNote: "Because 'ubiquitous' already means 'everywhere', avoid saying 'very ubiquitous' or 'more ubiquitous' in formal error-spotting sentences.",
    wordFamily: ["Ubiquity (Noun)", "Ubiquitously (Adverb)"],
  },
  ephemeral: {
    imageUrl: "/images/english/ephemeral.jpg",
    examplesBilingual: [
      { en: "Social media trends are often ephemeral, fading within a single week.", hi: "सोशल मीडिया ट्रेंड अक्सर क्षणभंगुर होते हैं, एक ही हफ्ते में खत्म हो जाते हैं।" },
      { en: "Fame built without strong fundamentals tends to be ephemeral.", hi: "बिना मजबूत बुनियाद के मिली लोकप्रियता ज़्यादातर अस्थायी होती है।" },
      { en: "Desert wildflowers are ephemeral beauties that bloom right after rare rain.", hi: "रेगिस्तानी फूल दुर्लभ बारिश के तुरंत बाद खिलने वाली अल्पकालिक सुंदरता हैं।" },
    ],
    usageNote: "Commonly contrasted with 'perennial', 'enduring', or 'permanent' in SSC CGL Tier 2 antonym questions.",
    wordFamily: ["Ephemerality (Noun)", "Ephemerally (Adverb)"],
  },
  pragmatic: {
    imageUrl: "/images/english/pragmatic.jpg",
    examplesBilingual: [
      { en: "The committee adopted a pragmatic roadmap to cut exam delays.", hi: "समिति ने परीक्षा में देरी कम करने के लिए एक व्यावहारिक योजना अपनाई।" },
      { en: "A pragmatic student skips overly lengthy questions and returns later.", hi: "एक व्यावहारिक छात्र बहुत लंबे सवाल छोड़कर बाद में उन्हें हल करता है।" },
      { en: "Solving water scarcity requires pragmatic local partnerships, not speeches.", hi: "पानी की कमी दूर करने के लिए भाषणों नहीं, बल्कि व्यावहारिक स्थानीय साझेदारी की ज़रूरत है।" },
    ],
    usageNote: "Carries a positive, sensible tone in Reading Comprehension. Often paired with 'approach', 'solution', 'leader', or 'policy'.",
    wordFamily: ["Pragmatism (Noun)", "Pragmatist (Noun)", "Pragmatically (Adverb)"],
  },
  candid: {
    imageUrl: "/images/english/candid.jpg",
    examplesBilingual: [
      { en: "She gave a candid assessment of her mock-test mistakes.", hi: "उसने अपने मॉक-टेस्ट की गलतियों का स्पष्ट और ईमानदार आकलन किया।" },
      { en: "Candidates value candid feedback from mentors over empty praise.", hi: "अभ्यर्थी खोखली तारीफ के बजाय मेंटर्स से सीधी और सच्ची सलाह पसंद करते हैं।" },
      { en: "During the interview, he remained calm and candid about his gap year.", hi: "इंटरव्यू के दौरान वह अपने गैप ईयर को लेकर शांत और स्पष्टवादी रहा।" },
    ],
    usageNote: "Do not confuse with 'candor/candour' (its noun form). Pair 'candid' with nouns like 'opinion', 'review', 'talk', 'interview', or 'camera shot'.",
    wordFamily: ["Candour / Candor (Noun)", "Candidly (Adverb)", "Candidness (Noun)"],
  },
  resilient: {
    imageUrl: "/images/english/resilient.jpg",
    examplesBilingual: [
      { en: "A resilient aspirant turns a missed cutoff into focused revision.", hi: "एक मज़बूत इरादों वाला अभ्यर्थी छूटे कटऑफ को फोकस्ड रिवीज़न में बदल देता है।" },
      { en: "Rural communities have built resilient crop systems against uneven rain.", hi: "ग्रामीण समुदायों ने असमान बारिश के खिलाफ टिकाऊ फसल प्रणाली विकसित की है।" },
      { en: "India's digital economy stayed remarkably resilient despite global shocks.", hi: "वैश्विक झटकों के बावजूद भारत की डिजिटल अर्थव्यवस्था बेहद लचीली और मज़बूत बनी रही।" },
    ],
    usageNote: "Frequently used in Banking/Editorial RC passages about economies, supply chains, climate adaptation, and mental toughness.",
    wordFamily: ["Resilience (Noun)", "Resiliently (Adverb)"],
  },
};

export function enrichVocabWord(w: VocabWord): VocabWord & {
  slug: string;
  examplesBilingual: BilingualSentence[];
  usageNote: string;
  wordFamily: string[];
} {
  const slug = w.slug || getWordSlug(w.word);
  const extra = WORD_DICTIONARY_EXTRAS[slug];
  return {
    ...w,
    slug,
    imageUrl: w.imageUrl || extra?.imageUrl,
    examplesBilingual:
      w.examplesBilingual && w.examplesBilingual.length > 0
        ? w.examplesBilingual
        : extra?.examplesBilingual || [
            { en: w.example, hi: `हिंदी अर्थ: ${w.hindiMeaning}` },
            { en: `In ${w.examTag} exams, "${w.word}" commonly appears in synonym/antonym sets.`, hi: `${w.examTag} परीक्षाओं में "${w.word}" अक्सर समानार्थी/विलोम प्रश्नों में पूछा जाता है।` },
          ],
    usageNote:
      w.usageNote ||
      extra?.usageNote ||
      `Use "${w.word}" (${w.pos}) precisely in context. Memorize its top synonyms (${w.synonyms.slice(0, 3).join(", ")}) alongside antonyms (${w.antonyms.slice(0, 2).join(", ")}) for SSC & Bank exams.`,
    wordFamily: w.wordFamily && w.wordFamily.length > 0 ? w.wordFamily : extra?.wordFamily || [w.word],
  };
}

export interface EditorialQuestion {
  id: string;
  type: "Direct Fact" | "Main Idea" | "Inference" | "Tone" | "Vocabulary";
  question: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
  hindiHint: string;
}

export interface EditorialPassage {
  id: string;
  title: string;
  category: "Economy & Tech" | "Social Editorial" | "Environment & GK" | "Banking & Policy";
  level: "Easy-Moderate" | "Moderate" | "Hard (Mains)";
  examFit: string;
  readTime: string;
  sourceLabel: string;
  paragraphs: string[];
  hindiSummary: string;
  vocabWords: Array<{
    word: string;
    hindi: string;
    pronunciation: string;
    meaning: string;
    synonyms: string[];
    antonyms: string[];
    trick: string;
  }>;
  questions: EditorialQuestion[];
}

export interface IdiomItem {
  idiom: string;
  category: "Colours" | "Animals" | "Body Parts" | "Human Nature" | "Situations";
  meaning: string;
  hindi: string;
  example: string;
  examTag: string;
}

export interface OwsItem {
  term: string;
  category: "People" | "Government (-cracy)" | "Killings (-cide)" | "Phobia & Mania" | "Study (-logy)";
  meaning: string;
  hindi: string;
  examTag: string;
}

export interface PhrasalVerbItem {
  verb: string;
  meaning: string;
  hindi: string;
  example: string;
  root: string;
}

export interface ConfusingPair {
  wordA: string;
  meaningA: string;
  hindiA: string;
  wordB: string;
  meaningB: string;
  hindiB: string;
  example: string;
}

export interface GrammarRuleCard {
  title: string;
  rule: string;
  wrong: string;
  right: string;
  hindiTip: string;
  blogSlug: string;
}

export interface LiveEnglishQuestion {
  id: number | string;
  topicTitle: string;
  topicSlug: string;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  examTag: string;
  difficulty: string;
}

export interface EnglishTopicSummary {
  id: number;
  slug: string;
  title: string;
  questionCount: number;
  avgPerPaper: string;
  weightageNote: string;
  kind: "Vocab" | "Grammar" | "Comprehension";
}

export interface EnglishBlogCard {
  slug: string;
  title: string;
  excerpt: string;
}

export const ENGLISH_TOPIC_META: Record<
  string,
  { avgPerPaper: string; weightageNote: string; kind: "Vocab" | "Grammar" | "Comprehension" }
> = {
  "ssc-cloze-test": { avgPerPaper: "3–5 Q", weightageNote: "Highest marks ROI in Tier 1 & 2", kind: "Comprehension" },
  "ssc-comprehension": { avgPerPaper: "2–4 Q", weightageNote: "Core for CGL Tier 2 & Bank Exams", kind: "Comprehension" },
  "ssc-para-jumble": { avgPerPaper: "1–3 Q", weightageNote: "PQRS sentence ordering", kind: "Comprehension" },
  "ssc-synonym": { avgPerPaper: "2 Q", weightageNote: "Frequently repeated PYQ roots", kind: "Vocab" },
  "ssc-antonym": { avgPerPaper: "2 Q", weightageNote: "Opposite meaning precision", kind: "Vocab" },
  "ssc-one-word-substitution": { avgPerPaper: "2 Q", weightageNote: "Roots: -cide, -cracy, -phobia", kind: "Vocab" },
  "ssc-idioms-and-phrases": { avgPerPaper: "2 Q", weightageNote: "Literal vs figurative traps", kind: "Vocab" },
  "ssc-spelling-test": { avgPerPaper: "2 Q", weightageNote: "Easy full marks with practice", kind: "Vocab" },
  "ssc-filler": { avgPerPaper: "1–2 Q", weightageNote: "Collocation & preposition fit", kind: "Grammar" },
  "ssc-common-error": { avgPerPaper: "2 Q", weightageNote: "Tense, SVA & preposition traps", kind: "Grammar" },
  "ssc-sentence-improvement": { avgPerPaper: "2 Q", weightageNote: "High accuracy booster", kind: "Grammar" },
  "ssc-voice": { avgPerPaper: "1–2 Q", weightageNote: "Fast 5-second rule elimination", kind: "Grammar" },
  "ssc-narration": { avgPerPaper: "1–2 Q", weightageNote: "Must-score in Tier 2 & CPO", kind: "Grammar" },
};

export const DAILY_VOCAB_BANK: VocabWord[] = [
  // Day 0 (Today)
  {
    id: "v-abate",
    word: "Abate",
    pos: "Verb",
    pronunciationHi: "अबेट",
    ipa: "/əˈbeɪt/",
    hindiMeaning: "कम होना, घटाना, शांत पड़ना",
    definition: "To become less intense, widespread, or severe.",
    hinglishTrick: "A-bate → 'ab heat' kam ho rahi hai, storm abate ho gaya.",
    synonyms: ["Subside", "Lessen", "Diminish", "Mitigate"],
    antonyms: ["Intensify", "Escalate", "Aggravate"],
    example: "The monsoon winds began to abate by evening, allowing flights to resume.",
    examTag: "SSC CGL / CHSL",
    dayGroup: 0,
  },
  {
    id: "v-ubiquitous",
    word: "Ubiquitous",
    pos: "Adjective",
    pronunciationHi: "यूबिक्विटस",
    ipa: "/juːˈbɪkwɪtəs/",
    hindiMeaning: "सर्वव्यापी, हर जगह मौजूद",
    definition: "Present, appearing, or found everywhere at the same time.",
    hinglishTrick: "Ubi + Quit → jo 'har jagah' ho, kahin se quit na kare — jaise UPI India mein!",
    synonyms: ["Omnipresent", "Pervasive", "Universal"],
    antonyms: ["Rare", "Scarce", "Uncommon"],
    example: "QR-code digital payments have become ubiquitous across small towns in India.",
    examTag: "SSC CPO / IBPS PO",
    dayGroup: 0,
  },
  {
    id: "v-ephemeral",
    word: "Ephemeral",
    pos: "Adjective",
    pronunciationHi: "इफेमरल",
    ipa: "/ɪˈfemərəl/",
    hindiMeaning: "क्षणभंगुर, बहुत कम समय तक रहने वाला",
    definition: "Lasting for a very short time; fleeting or transient.",
    hinglishTrick: "E-fem-eral → viral reel fame sirf kuch ghante rehta hai, ephemeral hota hai.",
    synonyms: ["Transient", "Fleeting", "Evanescent", "Momentary"],
    antonyms: ["Permanent", "Perennial", "Enduring"],
    example: "Social media trends are often ephemeral, fading within a single week.",
    examTag: "SSC CGL Tier 2",
    dayGroup: 0,
  },
  {
    id: "v-pragmatic",
    word: "Pragmatic",
    pos: "Adjective",
    pronunciationHi: "प्रैग्मैटिक",
    ipa: "/præɡˈmætɪk/",
    hindiMeaning: "व्यावहारिक, यथार्थवादी",
    definition: "Dealing with problems sensibly and realistically rather than theoretically.",
    hinglishTrick: "Prag-matic → 'practical' logic se automatic solve karne wala.",
    synonyms: ["Practical", "Realistic", "Sensible"],
    antonyms: ["Idealistic", "Impractical", "Utopian"],
    example: "The committee adopted a pragmatic roadmap to cut exam delays.",
    examTag: "IBPS / UPSC CSAT",
    dayGroup: 0,
  },
  {
    id: "v-candid",
    word: "Candid",
    pos: "Adjective",
    pronunciationHi: "कैंडिड",
    ipa: "/ˈkændɪd/",
    hindiMeaning: "स्पष्टवादी, निष्कपट, सच्चा",
    definition: "Truthful and straightforward; frank and open.",
    hinglishTrick: "Candid photo → natural aur bina filter ke, bilkul honest aur frank.",
    synonyms: ["Frank", "Blunt", "Outspoken", "Forthright"],
    antonyms: ["Guarded", "Evasive", "Deceitful"],
    example: "She gave a candid assessment of her mock-test mistakes.",
    examTag: "SSC CHSL / MTS",
    dayGroup: 0,
  },
  {
    id: "v-resilient",
    word: "Resilient",
    pos: "Adjective",
    pronunciationHi: "रेज़िलिएंट",
    ipa: "/rɪˈzɪliənt/",
    hindiMeaning: "लचीला, मुसीबत से जल्दी उबरने वाला",
    definition: "Able to withstand or recover quickly from difficult conditions.",
    hinglishTrick: "Re-sil-ient → girkar dubara 're-bounce' karne wala elastic mindset.",
    synonyms: ["Tough", "Flexible", "Hardy", "Elastic"],
    antonyms: ["Fragile", "Brittle", "Vulnerable"],
    example: "A resilient aspirant turns a missed cutoff into focused revision.",
    examTag: "SSC CGL / SBI PO",
    dayGroup: 0,
  },
  // Day 1
  {
    id: "v-ameliorate",
    word: "Ameliorate",
    pos: "Verb",
    pronunciationHi: "अमेलीओरेट",
    ipa: "/əˈmiːliəreɪt/",
    hindiMeaning: "सुधारना, बेहतर बनाना",
    definition: "To make something bad or unsatisfactory better.",
    hinglishTrick: "A-melio-rate → 'aaj mileage aur rate' dono improve kar diye!",
    synonyms: ["Improve", "Enhance", "Alleviate", "Mitigate"],
    antonyms: ["Worsen", "Aggravate", "Exacerbate"],
    example: "New metro corridors aim to ameliorate peak-hour traffic congestion.",
    examTag: "SSC CGL / IBPS",
    dayGroup: 1,
  },
  {
    id: "v-capricious",
    word: "Capricious",
    pos: "Adjective",
    pronunciationHi: "कप्रिशस",
    ipa: "/kəˈprɪʃəs/",
    hindiMeaning: "मनमौजी, पल-पल बदलने वाला",
    definition: "Given to sudden and unaccountable changes of mood or behaviour.",
    hinglishTrick: "Cap-ricious → jo 'cap' ki tarah roz colour aur mood badalta rahe.",
    synonyms: ["Fickle", "Volatile", "Unpredictable"],
    antonyms: ["Constant", "Consistent", "Steadfast"],
    example: "Farmers suffer heavily due to capricious monsoon rainfall.",
    examTag: "SSC CGL Tier 2",
    dayGroup: 1,
  },
  {
    id: "v-meticulous",
    word: "Meticulous",
    pos: "Adjective",
    pronunciationHi: "मेटिकुलस",
    ipa: "/məˈtɪkjʊləs/",
    hindiMeaning: "अति सावधान, बारीकी से काम करने वाला",
    definition: "Showing great attention to detail; very careful and precise.",
    hinglishTrick: "Me-tick-u-lous → har chhote point pe carefully tick lagane wala.",
    synonyms: ["Careful", "Thorough", "Precise", "Scrupulous"],
    antonyms: ["Careless", "Sloppy", "Negligent"],
    example: "Meticulous revision of PYQs helped him score 47 out of 50.",
    examTag: "SSC CHSL / CPO",
    dayGroup: 1,
  },
  {
    id: "v-lucid",
    word: "Lucid",
    pos: "Adjective",
    pronunciationHi: "ल्यूसिड",
    ipa: "/ˈluːsɪd/",
    hindiMeaning: "स्पष्ट, आसानी से समझ आने वाला",
    definition: "Expressed clearly and easy to understand.",
    hinglishTrick: "Lucid → 'light' jaisa crystal clear aur simple explanation.",
    synonyms: ["Clear", "Coherent", "Transparent", "Plain"],
    antonyms: ["Ambiguous", "Obscure", "Vague"],
    example: "The book explains complex grammar rules in a lucid manner.",
    examTag: "SSC CGL / MTS",
    dayGroup: 1,
  },
  // Day 2
  {
    id: "v-fastidious",
    word: "Fastidious",
    pos: "Adjective",
    pronunciationHi: "फैस्टिडियस",
    ipa: "/fæˈstɪdiəs/",
    hindiMeaning: "नखरेबाज, जिसे खुश करना कठिन हो",
    definition: "Very attentive to accuracy and detail; hard to please.",
    hinglishTrick: "Fast-idious → 'fast' aur perfect kaam chahiye, chhoti galti pe gussa.",
    synonyms: ["Fussy", "Picky", "Demanding", "Particular"],
    antonyms: ["Easygoing", "Carefree", "Indifferent"],
    example: "He is fastidious about keeping his desk spotless before studying.",
    examTag: "SSC CGL / Steno",
    dayGroup: 2,
  },
  {
    id: "v-benevolent",
    word: "Benevolent",
    pos: "Adjective",
    pronunciationHi: "बेनेवोलेंट",
    ipa: "/bəˈnevələnt/",
    hindiMeaning: "दयालु, परोपकारी",
    definition: "Well-meaning, kind, and generous.",
    hinglishTrick: "Root 'Bene' = good. Benevolent = doosron ka bhala chahne wala.",
    synonyms: ["Kind", "Altruistic", "Charitable", "Magnanimous"],
    antonyms: ["Malevolent", "Cruel", "Selfish"],
    example: "A benevolent donor funded scholarships for rural exam aspirants.",
    examTag: "SSC CHSL / GD",
    dayGroup: 2,
  },
  {
    id: "v-diligent",
    word: "Diligent",
    pos: "Adjective",
    pronunciationHi: "डिलिजेंट",
    ipa: "/ˈdɪlɪdʒənt/",
    hindiMeaning: "मेहनती, परिश्रमी",
    definition: "Having or showing care and conscientiousness in one's work.",
    hinglishTrick: "Dili-gent → jo 'dil' se aur intelligent tareeke se mehnat kare.",
    synonyms: ["Industrious", "Assiduous", "Hardworking", "Conscientious"],
    antonyms: ["Lazy", "Indolent", "Lethargic"],
    example: "Diligent daily reading builds speed for comprehension passages.",
    examTag: "SSC MTS / CHSL",
    dayGroup: 2,
  },
  {
    id: "v-obscure",
    word: "Obscure",
    pos: "Adjective",
    pronunciationHi: "ऑब्स्क्योर",
    ipa: "/əbˈskjʊə/",
    hindiMeaning: "अस्पष्ट, अज्ञात, धुंधला",
    definition: "Not clearly expressed or not widely known.",
    hinglishTrick: "Ob-scure → jo secure/chhupa ho aur saaf na dikhe.",
    synonyms: ["Vague", "Ambiguous", "Unclear", "Esoteric"],
    antonyms: ["Clear", "Lucid", "Renowned"],
    example: "Avoid using obscure idioms in formal descriptive essays.",
    examTag: "SSC CPO / IBPS",
    dayGroup: 2,
  },
  // Day 3
  {
    id: "v-alacrity",
    word: "Alacrity",
    pos: "Noun",
    pronunciationHi: "अलैक्रिटी",
    ipa: "/əˈlækrɪti/",
    hindiMeaning: "तत्परता, उत्साह, फुर्ती",
    definition: "Brisk and cheerful readiness.",
    hinglishTrick: "A-lac-rity → 'alert' hokar turant ready rehna.",
    synonyms: ["Eagerness", "Willingness", "Promptness", "Zeal"],
    antonyms: ["Apathy", "Reluctance", "Indifference"],
    example: "Candidates accepted the free typing-drill challenge with alacrity.",
    examTag: "SSC CGL Tier 2",
    dayGroup: 3,
  },
  {
    id: "v-laconic",
    word: "Laconic",
    pos: "Adjective",
    pronunciationHi: "लैकॉनिक",
    ipa: "/ləˈkɒnɪk/",
    hindiMeaning: "संक्षिप्त, कम शब्दों में बोलने वाला",
    definition: "Using very few words; concise to the point of seeming curt.",
    hinglishTrick: "La-con-ic → 'la-count' words! Sirf 2-3 shabdon mein jawab dena.",
    synonyms: ["Concise", "Terse", "Succinct", "Brief"],
    antonyms: ["Verbose", "Loquacious", "Wordy"],
    example: "His laconic reply ended the heated debate immediately.",
    examTag: "SSC CGL / CDS",
    dayGroup: 3,
  },
  {
    id: "v-exacerbate",
    word: "Exacerbate",
    pos: "Verb",
    pronunciationHi: "इग्ज़ैसर्बेट",
    ipa: "/ɪɡˈzæsəbeɪt/",
    hindiMeaning: "और बिगाड़ना, स्थिति को बदतर करना",
    definition: "To make a problem, bad situation, or negative feeling worse.",
    hinglishTrick: "Exa-cer-bate → extra 'sour' bana dena, baat aur bigad gayi.",
    synonyms: ["Worsen", "Aggravate", "Intensify", "Compound"],
    antonyms: ["Alleviate", "Mitigate", "Relieve"],
    example: "Unregulated parking only serves to exacerbate city traffic jams.",
    examTag: "IBPS PO / SSC CGL",
    dayGroup: 3,
  },
  {
    id: "v-frugal",
    word: "Frugal",
    pos: "Adjective",
    pronunciationHi: "फ्रूगल",
    ipa: "/ˈfruːɡəl/",
    hindiMeaning: "मितव्ययी, सोच-समझकर खर्च करने वाला",
    definition: "Sparing or economical with money or resources.",
    hinglishTrick: "Fru-gal → jo 'free' ya sasta jugad dhundhe, fuzoolkharchi na kare.",
    synonyms: ["Thrifty", "Economical", "Prudent", "Parsimonious"],
    antonyms: ["Extravagant", "Spendthrift", "Lavish"],
    example: "Frugal habits during preparation help students manage tight budgets.",
    examTag: "SSC CHSL / MTS",
    dayGroup: 3,
  },
  // Day 4
  {
    id: "v-gregarious",
    word: "Gregarious",
    pos: "Adjective",
    pronunciationHi: "ग्रिगेरियस",
    ipa: "/ɡrɪˈɡeəriəs/",
    hindiMeaning: "मिलनसार, झुंड में रहने वाला",
    definition: "Fond of company; sociable and outgoing.",
    hinglishTrick: "Greg = group. Group mein rehne wala = gregarious.",
    synonyms: ["Sociable", "Outgoing", "Convivial", "Affable"],
    antonyms: ["Introverted", "Reclusive", "Aloof"],
    example: "Her gregarious nature made group study sessions lively and productive.",
    examTag: "SSC CGL / CPO",
    dayGroup: 4,
  },
  {
    id: "v-tenacious",
    word: "Tenacious",
    pos: "Adjective",
    pronunciationHi: "टिनेशस",
    ipa: "/təˈneɪʃəs/",
    hindiMeaning: "दृढ़ निश्चयी, हार न मानने वाला",
    definition: "Tending to keep a firm hold; determined and persistent.",
    hinglishTrick: "Ten-acious → 10 attempts tak bhi focus na chhodne wala.",
    synonyms: ["Persistent", "Steadfast", "Determined", "Resolute"],
    antonyms: ["Yielding", "Weak", "Irresolute"],
    example: "Tenacious practice in arithmetic raised his accuracy above 92%.",
    examTag: "SSC CGL / SBI PO",
    dayGroup: 4,
  },
  {
    id: "v-magnanimous",
    word: "Magnanimous",
    pos: "Adjective",
    pronunciationHi: "मैग्नैनमस",
    ipa: "/mæɡˈnænɪməs/",
    hindiMeaning: "उदार, बड़े दिल वाला",
    definition: "Generous or forgiving, especially toward a rival or less powerful person.",
    hinglishTrick: "Magna (big) + Anima (soul/heart) = bade dil wala insaan.",
    synonyms: ["Generous", "Noble", "Forgiving", "Benevolent"],
    antonyms: ["Petty", "Mean", "Vindictive"],
    example: "The captain was magnanimous in praising the opposing team's effort.",
    examTag: "SSC CGL / NDA",
    dayGroup: 4,
  },
  {
    id: "v-sagacious",
    word: "Sagacious",
    pos: "Adjective",
    pronunciationHi: "सगेशस",
    ipa: "/səˈɡeɪʃəs/",
    hindiMeaning: "बुद्धिमान, दूरदर्शी",
    definition: "Having or showing keen mental discernment and good judgement.",
    hinglishTrick: "Sag-acious → 'sage' (rishi) ki tarah smart aur wise faisla lene wala.",
    synonyms: ["Wise", "Astute", "Judicious", "Discerning"],
    antonyms: ["Foolish", "Naive", "Imprudent"],
    example: "Skipping two lengthy puzzles early was a sagacious exam decision.",
    examTag: "SSC CGL Tier 2",
    dayGroup: 4,
  },
  // Day 5
  {
    id: "v-transient",
    word: "Transient",
    pos: "Adjective",
    pronunciationHi: "ट्रैन्ज़िएंट",
    ipa: "/ˈtrænziənt/",
    hindiMeaning: "अस्थायी, कुछ देर का",
    definition: "Lasting only for a short time; impermanent.",
    hinglishTrick: "Trans-ient → 'transit' station pe koi permanent nahi rukta.",
    synonyms: ["Fleeting", "Temporary", "Brief", "Ephemeral"],
    antonyms: ["Permanent", "Lasting", "Perpetual"],
    example: "The heatwave was transient, ending with Saturday's thunderstorm.",
    examTag: "SSC CHSL / IBPS",
    dayGroup: 5,
  },
  {
    id: "v-candor",
    word: "Candour",
    pos: "Noun",
    pronunciationHi: "कैंडर",
    ipa: "/ˈkændə/",
    hindiMeaning: "ईमानदारी, स्पष्टवादिता",
    definition: "The quality of being open, honest, and frank.",
    hinglishTrick: "Candid ka noun form = Candour (khuli sachchai).",
    synonyms: ["Honesty", "Frankness", "Sincerity", "Openness"],
    antonyms: ["Deceit", "Secrecy", "Hypocrisy"],
    example: "The mentor spoke with candour about what Tier 2 demands.",
    examTag: "IBPS PO / UPSC",
    dayGroup: 5,
  },
  {
    id: "v-mitigate",
    word: "Mitigate",
    pos: "Verb",
    pronunciationHi: "मिटिगेट",
    ipa: "/ˈmɪtɪɡeɪt/",
    hindiMeaning: "कम करना, हल्का करना",
    definition: "To make something less severe, serious, or painful.",
    hinglishTrick: "Miti-gate → 'mitti' daal kar aag ya dard kam kar dena.",
    synonyms: ["Reduce", "Ease", "Alleviate", "Lessen"],
    antonyms: ["Aggravate", "Intensify", "Exacerbate"],
    example: "Mock tests mitigate exam-hall anxiety over time.",
    examTag: "SSC CGL / RRB",
    dayGroup: 5,
  },
  {
    id: "v-reticent",
    word: "Reticent",
    pos: "Adjective",
    pronunciationHi: "रेटिसेंट",
    ipa: "/ˈretɪsənt/",
    hindiMeaning: "अल्पभाषी, कम बोलने वाला",
    definition: "Not revealing one's thoughts or feelings readily; reserved.",
    hinglishTrick: "Re-ti-cent → silent rehta hai, har kisi se baat share nahi karta.",
    synonyms: ["Reserved", "Taciturn", "Quiet", "Restrained"],
    antonyms: ["Loquacious", "Garrulous", "Talkative"],
    example: "Though reticent in class, Aarav topped the weekly reasoning test.",
    examTag: "SSC CPO / Steno",
    dayGroup: 5,
  },
];

export const DAILY_EDITORIAL_PASSAGES: EditorialPassage[] = [
  {
    id: "ai-jobs-economy",
    title: "AI & the Velocity of Job Transition",
    category: "Economy & Tech",
    level: "Moderate",
    examFit: "SSC CGL Tier 2 · IBPS PO",
    readTime: "3 min read",
    sourceLabel: "SSCZone Original Editorial",
    paragraphs: [
      "In an era defined by rapid digital transformation, artificial intelligence has emerged as a double-edged sword for global labour markets. On one hand, automation promises unprecedented efficiencies, streamlined supply chains, and the elimination of repetitive tasks. Conversely, this leap has triggered profound anxiety regarding job displacement. Unlike earlier industrial revolutions that primarily substituted manual labour with machinery, the current wave targets cognitive capabilities, reshaping legal research, financial forecasting, and routine software coding.",
      "Economists often argue that displacement is a natural stage of creative destruction, wherein obsolete roles give way to new market demands. Yet the critical bottleneck today is the velocity of transition. The widening gap between vanishing occupations and specialised skill acquisition leaves a vast demographic vulnerable to structural unemployment. Merely advising displaced workers to upskill overlooks systemic educational deficits and uneven digital access. Policymakers and employers must therefore pivot from reactive safety nets to proactive human-capital investment, ensuring education evolves in tandem with technology.",
    ],
    hindiSummary:
      "यह गद्यांश बताता है कि जहाँ AI और ऑटोमेशन से कार्यक्षमता बढ़ी है, वहीं इस बार यह शारीरिक काम की जगह मानसिक (cognitive) नौकरियों को भी प्रभावित कर रहा है। मुख्य चुनौती बदलाव की तेज़ गति है — सिर्फ 'upskill' की सलाह देना पर्याप्त नहीं है; सरकार और कंपनियों को शिक्षा और प्रशिक्षण में पहले से निवेश करना होगा।",
    vocabWords: [
      {
        word: "unprecedented",
        hindi: "अभूतपूर्व, जो पहले कभी न हुआ हो",
        pronunciation: "अनप्रेसिडेंटेड",
        meaning: "Never done or known before.",
        synonyms: ["Unmatched", "Novel", "Extraordinary"],
        antonyms: ["Ordinary", "Common", "Familiar"],
        trick: "Un + Precedent (pehle ka example nahi).",
      },
      {
        word: "cognitive",
        hindi: "संज्ञानात्मक, दिमाग व सोच से जुड़ा",
        pronunciation: "कॉग्निटिव",
        meaning: "Relating to mental processes such as thinking, reasoning, and memory.",
        synonyms: ["Mental", "Intellectual", "Analytical"],
        antonyms: ["Physical", "Manual"],
        trick: "Cognition = dimag ki samajh aur reasoning power.",
      },
      {
        word: "obsolete",
        hindi: "अप्रचलित, पुराना पड़ चुका",
        pronunciation: "ऑब्सोलीट",
        meaning: "No longer produced or used; out of date.",
        synonyms: ["Outdated", "Antiquated", "Archaic"],
        antonyms: ["Modern", "Current", "Contemporary"],
        trick: "Floppy disk aur pager ab obsolete ho gaye hain.",
      },
      {
        word: "vulnerable",
        hindi: "असुरक्षित, आसानी से प्रभावित होने वाला",
        pronunciation: "वल्नरेबल",
        meaning: "Exposed to the possibility of harm or risk.",
        synonyms: ["Exposed", "Susceptible", "Defenceless"],
        antonyms: ["Resilient", "Protected", "Secure"],
        trick: "Bin backup ke worker unemployment ke liye vulnerable hai.",
      },
      {
        word: "bottleneck",
        hindi: "अवरोध, मुख्य रुकावट",
        pronunciation: "बॉटलनेक",
        meaning: "A point of congestion or delay that slows an entire process.",
        synonyms: ["Obstacle", "Hurdle", "Impediment"],
        antonyms: ["Accelerator", "Facilitator"],
        trick: "Bottle ka patla neck — pani dheere nikalta hai, yaani rukaawat.",
      },
      {
        word: "proactive",
        hindi: "सक्रिय, समस्या से पहले कदम उठाने वाला",
        pronunciation: "प्रोएक्टिव",
        meaning: "Acting in advance to deal with an expected challenge.",
        synonyms: ["Forward-looking", "Preventive", "Initiative-taking"],
        antonyms: ["Reactive", "Passive"],
        trick: "Pro (before) + active = pehle se taiyaari.",
      },
    ],
    questions: [
      {
        id: "ai-q1",
        type: "Direct Fact",
        question: "How does the current AI wave differ from earlier industrial revolutions?",
        options: [
          "It replaces only manual factory tasks with engines.",
          "It targets cognitive abilities affecting white-collar roles.",
          "It completely removes the need for education reforms.",
          "It moves much more slowly than past industrial shifts.",
        ],
        answer: 1,
        explanation: "Paragraph 1 explicitly contrasts manual labour substitution with the current wave targeting 'cognitive capabilities'.",
        hindiHint: "पहले की क्रांति शारीरिक काम बदलती थी; AI मानसिक/cognitive काम पर असर डाल रहा है।",
      },
      {
        id: "ai-q2",
        type: "Main Idea",
        question: "What does the author identify as the 'critical bottleneck' in today's job market?",
        options: [
          "Corporations refusing to adopt digital automation",
          "The complete absence of new occupations globally",
          "The rapid velocity of job loss compared to skill acquisition",
          "A shortage of repetitive manufacturing jobs",
        ],
        answer: 2,
        explanation: "The passage states that the gap between vanishing jobs and slow skill acquisition leaves workers vulnerable.",
        hindiHint: "मुख्य बाधा पुरानी नौकरी खत्म होने और नई स्किल सीखने के बीच की रफ्तार (velocity) का अंतर है।",
      },
      {
        id: "ai-q3",
        type: "Inference",
        question: "Why does the author find simply telling workers to 'upskill' inadequate?",
        options: [
          "Because workers dislike learning modern tools",
          "Because it ignores educational deficits and unequal access",
          "Because government safety nets already solve unemployment",
          "Because AI cannot perform any analytical tasks",
        ],
        answer: 1,
        explanation: "Paragraph 2 warns that advising workers to upskill 'overlooks systemic educational deficits and uneven digital access'.",
        hindiHint: "यह सलाह बुनियादी शिक्षा की कमी और असमान डिजिटल पहुँच को नज़रअंदाज़ करती है।",
      },
      {
        id: "ai-q4",
        type: "Tone",
        question: "Which tone best describes the author's writing in this passage?",
        options: ["Sarcastic and dismissive", "Balanced and analytical", "Alarmist and hopeless", "Light-hearted and comic"],
        answer: 1,
        explanation: "The author presents both AI efficiencies and displacement risks calmly, then recommends policy action.",
        hindiHint: "लेखक फायदे और नुकसान दोनों को संतुलित व विश्लेषणात्मक ढंग से रखता है।",
      },
      {
        id: "ai-q5",
        type: "Vocabulary",
        question: "Choose the word closest in meaning to 'vulnerable' as used in the passage.",
        options: ["Resilient", "Exposed", "Competent", "Invincible"],
        answer: 1,
        explanation: "Vulnerable means at risk or 'exposed' to harm (here, structural unemployment).",
        hindiHint: "Vulnerable = असुरक्षित / Exposed।",
      },
    ],
  },
  {
    id: "urban-traffic-india",
    title: "Solving India's Daily Urban Traffic Gridlock",
    category: "Social Editorial",
    level: "Easy-Moderate",
    examFit: "SSC CHSL · MTS · GD · CGL",
    readTime: "3 min read",
    sourceLabel: "SSCZone Original Editorial",
    paragraphs: [
      "Rapid urbanisation across Indian cities over the past two decades has brought economic vitality, yet it has also created crippling daily traffic congestion. Peak-hour travel in hubs such as Bengaluru, Mumbai, and Delhi often turns a short commute into an exhausting test of patience. Rising incomes and easy auto-finance have accelerated private vehicle ownership far faster than roads can expand.",
      "Systemic disregard for traffic discipline further exacerbates the chaos. Encroachments, illegal roadside parking, and ignored lane rules routinely cut functional road capacity nearly in half. Although metro lines and electric buses are growing, weak last-mile connectivity pushes commuters back toward personal cars and two-wheelers. Resolving this urban paralysis calls for intelligent traffic signalling, impartial enforcement, and safe footpaths that make public transit genuinely convenient.",
    ],
    hindiSummary:
      "पिछले दो दशकों में शहरीकरण के साथ निजी गाड़ियों की तेज़ बढ़ोतरी, सड़क अतिक्रमण, गलत पार्किंग और कमज़ोर लास्ट-माइल कनेक्टिविटी के कारण भारतीय शहरों में ट्रैफिक जाम गंभीर संकट बन चुका है। स्मार्ट सिग्नल, सख्त नियम पालन और बेहतर पब्लिक ट्रांसपोर्ट ही इसका समाधान हैं।",
    vocabWords: [
      {
        word: "crippling",
        hindi: "गंभीर रूप से बाधित करने वाला",
        pronunciation: "क्रिपलिंग",
        meaning: "Causing severe damage or stopping normal functioning.",
        synonyms: ["Paralysing", "Severe", "Debilitating"],
        antonyms: ["Harmless", "Minor", "Helpful"],
        trick: "Traffic itna severe ki city ka move karna ruk jaye.",
      },
      {
        word: "exacerbates",
        hindi: "बदतर कर देता है",
        pronunciation: "इग्ज़ैसर्बेट्स",
        meaning: "Makes a bad situation worse.",
        synonyms: ["Worsens", "Aggravates", "Inflames"],
        antonyms: ["Alleviates", "Mitigates", "Eases"],
        trick: "Rule todne se problem aur bigad jaati hai.",
      },
      {
        word: "encroachments",
        hindi: "अवैध कब्जा / अतिक्रमण",
        pronunciation: "एनक्रोचमेंट्स",
        meaning: "Illegal intrusion onto public land or footpaths.",
        synonyms: ["Intrusion", "Trespassing", "Invasion"],
        antonyms: ["Withdrawal", "Clearance"],
        trick: "Road pe dukan badha lena = encroachment.",
      },
      {
        word: "impartial",
        hindi: "निष्पक्ष, बिना पक्षपात के",
        pronunciation: "इम्पार्शल",
        meaning: "Treating all rivals or disputants equally; fair.",
        synonyms: ["Unbiased", "Neutral", "Fair"],
        antonyms: ["Biased", "Prejudiced", "Partial"],
        trick: "Im + partial = kisi ka paksh na lena.",
      },
    ],
    questions: [
      {
        id: "tr-q1",
        type: "Direct Fact",
        question: "Why has private vehicle ownership outpaced road expansion?",
        options: [
          "Elimination of all public bus services",
          "Rising incomes combined with easy auto-finance",
          "Complete ban on metro construction",
          "Lower urban population growth",
        ],
        answer: 1,
        explanation: "Paragraph 1 cites rising incomes and easy auto-finance as the drivers of rapid private vehicle growth.",
        hindiHint: "बढ़ती आय और आसान ऑटो-लोन ने निजी गाड़ियों की संख्या बढ़ाई।",
      },
      {
        id: "tr-q2",
        type: "Direct Fact",
        question: "What cuts functional road capacity nearly in half?",
        options: [
          "Electric buses and wide footpaths",
          "Intelligent traffic signalling systems",
          "Encroachments, illegal parking, and broken lane discipline",
          "Strict enforcement of road safety laws",
        ],
        answer: 2,
        explanation: "Paragraph 2 directly attributes lost road capacity to encroachments, illegal parking, and ignored lane rules.",
        hindiHint: "अतिक्रमण, गलत पार्किंग और लेन अनुशासन न मानना।",
      },
      {
        id: "tr-q3",
        type: "Inference",
        question: "What does 'weak last-mile connectivity' imply for a daily commuter?",
        options: [
          "Roads outside the city have weak asphalt.",
          "Reaching a home or office from a metro/bus stop is inconvenient.",
          "Traffic lights lose mobile network coverage.",
          "Metro trains run too fast between stations.",
        ],
        answer: 1,
        explanation: "Last-mile connectivity refers to the short link between transit stations and final destinations.",
        hindiHint: "स्टेशन से घर/ऑफिस तक पहुँचने की आसान सुविधा की कमी।",
      },
      {
        id: "tr-q4",
        type: "Tone",
        question: "What is the author's tone throughout the passage?",
        options: ["Celebratory", "Analytical and concerned", "Indifferent", "Humorous"],
        answer: 1,
        explanation: "The author evaluates causes calmly and raises concern while offering pragmatic solutions.",
        hindiHint: "विश्लेषणात्मक और चिंतित (समाधान सहित)।",
      },
      {
        id: "tr-q5",
        type: "Vocabulary",
        question: "Which word is the exact ANTONYM of 'exacerbate'?",
        options: ["Aggravate", "Alleviate", "Escalate", "Worsen"],
        answer: 1,
        explanation: "Exacerbate means worsen; alleviate means make less severe.",
        hindiHint: "Exacerbate (बढ़ाना/बिगाड़ना) × Alleviate (कम करना)।",
      },
    ],
  },
  {
    id: "india-wetlands-ramsar",
    title: "Wetlands: Nature's Flood Sponges Under Pressure",
    category: "Environment & GK",
    level: "Moderate",
    examFit: "SSC CGL · RRB NTPC · UPSC CSAT",
    readTime: "3 min read",
    sourceLabel: "SSCZone Original Editorial",
    paragraphs: [
      "Often dismissed as barren marshes, wetlands are among the most productive ecosystems on Earth. Acting as natural sponges, they absorb excess monsoon rainwater, recharge underground aquifers, filter industrial pollutants, and shelter migratory birds travelling thousands of kilometres along global flyways. Coastal mangroves further buffer vulnerable shorelines against tropical cyclones.",
      "India's steady expansion of Ramsar-designated wetlands reflects growing recognition of this ecological value. Yet formal designation alone cannot guarantee conservation. Rapid real-estate reclamation, untreated sewage discharge, and invasive aquatic weeds continue to shrink urban lakes. Sustainable protection requires community stewardship, strict buffer-zone enforcement, and integrating wetland health directly into city drainage planning.",
    ],
    hindiSummary:
      "आर्द्रभूमि (wetlands) प्राकृतिक स्पंज की तरह बाढ़ रोकती हैं, भूजल बढ़ाती हैं और प्रवासी पक्षियों को आश्रय देती हैं। भारत ने Ramsar साइट्स बढ़ाई हैं, पर केवल दर्जा मिलने से सुरक्षा नहीं होती — अतिक्रमण, सीवेज और आक्रामक पौधों को रोकने के लिए स्थानीय भागीदारी और सख्त नियम ज़रूरी हैं।",
    vocabWords: [
      {
        word: "aquifers",
        hindi: "भूजल भंडार / जलभृत",
        pronunciation: "एक्विफर्स",
        meaning: "Underground layers of rock holding groundwater.",
        synonyms: ["Groundwater reserves", "Water table"],
        antonyms: [],
        trick: "Aqua (water) + fer (carry) = zameen ke neeche paani store.",
      },
      {
        word: "buffer",
        hindi: "सुरक्षा कवच / झटका रोकने वाला",
        pronunciation: "बफर",
        meaning: "To lessen or cushion the impact of something harmful.",
        synonyms: ["Shield", "Cushion", "Protect"],
        antonyms: ["Expose", "Weaken"],
        trick: "Mangroves cyclone ke force ko buffer (kam) karte hain.",
      },
      {
        word: "invasive",
        hindi: "आक्रामक, तेज़ी से फैलने वाला",
        pronunciation: "इनवेसिव",
        meaning: "Tending to spread aggressively and harm native species.",
        synonyms: ["Encroaching", "Intrusive", "Aggressive"],
        antonyms: ["Native", "Contained"],
        trick: "Invade karne wale paudhe jo poori lake dhang lein.",
      },
      {
        word: "stewardship",
        hindi: "संरक्षण की ज़िम्मेदारी / देखभाल",
        pronunciation: "स्टीवर्डशिप",
        meaning: "Responsible management and care of shared resources.",
        synonyms: ["Guardianship", "Conservation", "Custodianship"],
        antonyms: ["Neglect", "Exploitation"],
        trick: "Nature ka steward (zimmedaar guardian) banna.",
      },
    ],
    questions: [
      {
        id: "wt-q1",
        type: "Direct Fact",
        question: "Why are wetlands called 'natural sponges' in the passage?",
        options: [
          "They produce synthetic foam for urban construction.",
          "They absorb excess rainwater and recharge groundwater aquifers.",
          "They dry up completely during heavy monsoons.",
          "They block migratory birds from landing.",
        ],
        answer: 1,
        explanation: "Paragraph 1 explains that wetlands absorb excess monsoon rain and recharge aquifers like a sponge.",
        hindiHint: "ये अतिरिक्त बारिश का पानी सोखकर भूजल बढ़ाती हैं।",
      },
      {
        id: "wt-q2",
        type: "Inference",
        question: "What limitation of Ramsar designation does the passage highlight?",
        options: [
          "Ramsar status prevents local communities from fishing.",
          "Designation by itself cannot prevent pollution or land reclamation.",
          "Ramsar sites only exist along India's southern coastline.",
          "Global flyways skip all designated wetlands.",
        ],
        answer: 1,
        explanation: "The passage notes 'formal designation alone cannot guarantee conservation' without active enforcement.",
        hindiHint: "सिर्फ टैग मिलने से अतिक्रमण और सीवेज नहीं रुकता।",
      },
      {
        id: "wt-q3",
        type: "Main Idea",
        question: "Which title best suits this passage?",
        options: [
          "The Rise of Urban Real Estate in India",
          "Why Wetlands Need Action Beyond Designation",
          "History of Tropical Cyclones",
          "Top 10 Bird Sanctuaries to Visit",
        ],
        answer: 1,
        explanation: "The passage moves from wetland benefits to threats and concludes with real enforcement measures beyond Ramsar labels.",
        hindiHint: "आर्द्रभूमि का महत्व और केवल दर्जे से आगे वास्तविक संरक्षण की ज़रूरत।",
      },
      {
        id: "wt-q4",
        type: "Direct Fact",
        question: "Which threat to urban lakes is NOT listed in the passage?",
        options: ["Real-estate reclamation", "Untreated sewage discharge", "Invasive aquatic weeds", "Excessive snowfall"],
        answer: 3,
        explanation: "Snowfall is never mentioned; the other three appear verbatim in Paragraph 2.",
        hindiHint: "अत्यधिक बर्फबारी (snowfall) का कोई ज़िक्र नहीं है।",
      },
      {
        id: "wt-q5",
        type: "Vocabulary",
        question: "What is the closest synonym of 'stewardship'?",
        options: ["Neglect", "Guardianship", "Reclamation", "Discharge"],
        answer: 1,
        explanation: "Stewardship means responsible care or guardianship of a resource.",
        hindiHint: "Stewardship = ज़िम्मेदारी से देखभाल / Guardianship।",
      },
    ],
  },
  {
    id: "digital-payments-upi",
    title: "Digital Public Infrastructure & Financial Inclusion",
    category: "Banking & Policy",
    level: "Hard (Mains)",
    examFit: "SBI PO · IBPS PO Mains · CGL Tier 2",
    readTime: "4 min read",
    sourceLabel: "SSCZone Original Editorial",
    paragraphs: [
      "India's Unified Payments Interface has redefined how low-value retail transactions occur across both metropolitan corridors and remote rural mandis. By building interoperable rails as public goods rather than walled proprietary silos, policymakers dramatically lowered transaction friction for street vendors, small merchants, and first-time bank users. Formal digital footprints have in turn unlocked micro-credit channels that previously remained inaccessible to cash-dependent enterprises.",
      "Nevertheless, rapid digitisation magnifies asymmetric risks. First-time users lacking cyber hygiene remain prime targets for phishing links, spoofed payment alerts, and social-engineering scams. Sustaining public trust therefore hinges on pairing seamless convenience with robust grievance redressal, vernacular safety prompts, and real-time fraud monitoring. Financial inclusion succeeds not merely when accounts are opened, but when citizens transact with confidence.",
    ],
    hindiSummary:
      "UPI जैसे इंटरऑपरेबल डिजिटल ढाँचे ने छोटे दुकानदारों और ग्रामीण उपयोगकर्ताओं के लिए भुगतान आसान किया और माइक्रो-क्रेडिट के दरवाज़े खोले। लेकिन फ़िशिंग और ऑनलाइन ठगी का जोखिम भी बढ़ा है — असली वित्तीय समावेशन तभी होगा जब सुरक्षा, स्थानीय भाषा में अलर्ट और तेज़ शिकायत निवारण भी मजबूत हो।",
    vocabWords: [
      {
        word: "interoperable",
        hindi: "आपस में जुड़कर काम करने योग्य",
        pronunciation: "इंटरऑपरेबल",
        meaning: "Capable of working seamlessly across different apps, banks, or platforms.",
        synonyms: ["Compatible", "Integrated", "Cross-platform"],
        antonyms: ["Incompatible", "Isolated"],
        trick: "PhonePe se GPay ya kisi bhi bank mein instant pay.",
      },
      {
        word: "proprietary",
        hindi: "निजी स्वामित्व वाला / बंद सिस्टम",
        pronunciation: "प्रोप्रायटरी",
        meaning: "Owned exclusively by a single company and not open to others.",
        synonyms: ["Private", "Exclusive", "Closed"],
        antonyms: ["Open-source", "Public"],
        trick: "Property jaisa sirf ek company ka control.",
      },
      {
        word: "asymmetric",
        hindi: "असमान, एकतरफा",
        pronunciation: "असिमेट्रिक",
        meaning: "Lacking equality or balance between two sides.",
        synonyms: ["Uneven", "Lopsided", "Disproportionate"],
        antonyms: ["Balanced", "Symmetric"],
        trick: "A (not) + symmetric = barabar na hona (new users pe zyada risk).",
      },
      {
        word: "vernacular",
        hindi: "स्थानीय / मातृभाषा",
        pronunciation: "वर्नाक्युलर",
        meaning: "The native language spoken by ordinary people in a region.",
        synonyms: ["Local", "Native", "Regional"],
        antonyms: ["Foreign", "Formal"],
        trick: "Hindi/Tamil/Marathi jaise local language alerts.",
      },
      {
        word: "redressal",
        hindi: "शिकायत का निवारण / सुधार",
        pronunciation: "रिड्रेसल",
        meaning: "Remedy or compensation for a grievance or wrong.",
        synonyms: ["Remedy", "Rectification", "Resolution"],
        antonyms: ["Neglect", "Aggravation"],
        trick: "Fraud ke baad paise wapas/samasya solve = redressal.",
      },
    ],
    questions: [
      {
        id: "dp-q1",
        type: "Direct Fact",
        question: "How have formal digital transaction footprints benefited cash-dependent businesses?",
        options: [
          "By removing all bank accounts from rural areas",
          "By unlocking previously inaccessible micro-credit channels",
          "By replacing public infrastructure with private silos",
          "By ending all need for cyber safety alerts",
        ],
        answer: 1,
        explanation: "Paragraph 1 notes that formal digital footprints unlocked micro-credit for small cash-based enterprises.",
        hindiHint: "डिजिटल लेन-देन का रिकॉर्ड छोटे व्यापारियों को माइक्रो-क्रेडिट दिलाता है।",
      },
      {
        id: "dp-q2",
        type: "Inference",
        question: "What does the phrase 'walled proprietary silos' refer to?",
        options: [
          "Grain warehouses in rural mandis",
          "Closed payment systems restricted to one company's users",
          "Government bank lockers",
          "Physical ATM booths",
        ],
        answer: 1,
        explanation: "It contrasts open, interoperable public rails with closed private apps that do not communicate with rivals.",
        hindiHint: "बंद निजी सिस्टम जो दूसरी कंपनियों के ऐप के साथ काम न करें।",
      },
      {
        id: "dp-q3",
        type: "Direct Fact",
        question: "According to the passage, who faces prime risk from phishing and payment scams?",
        options: [
          "Global banking regulators",
          "First-time users lacking cyber hygiene",
          "Only large metropolitan exporters",
          "Software engineers building payment rails",
        ],
        answer: 1,
        explanation: "Paragraph 2 identifies 'first-time users lacking cyber hygiene' as prime targets.",
        hindiHint: "नए यूज़र जिन्हें साइबर सुरक्षा की पूरी जानकारी नहीं है।",
      },
      {
        id: "dp-q4",
        type: "Main Idea",
        question: "What defines true financial inclusion according to the concluding sentence?",
        options: [
          "Simply opening the highest number of bank accounts",
          "Eliminating every cash transaction in one month",
          "Enabling citizens to transact safely and with confidence",
          "Blocking rural merchants from digital platforms",
        ],
        answer: 2,
        explanation: "True inclusion means citizens 'transact with confidence', not merely holding an open account.",
        hindiHint: "केवल खाता खोलना नहीं, बल्कि भरोसे और सुरक्षा से लेन-देन कर पाना।",
      },
      {
        id: "dp-q5",
        type: "Vocabulary",
        question: "Choose the best meaning of 'vernacular' in the passage.",
        options: ["Encrypted code", "Local regional language", "Foreign currency", "Banking penalty"],
        answer: 1,
        explanation: "Vernacular refers to the local/native language spoken by citizens.",
        hindiHint: "Vernacular = स्थानीय / क्षेत्रीय भाषा।",
      },
    ],
  },
];

export const IDIOMS_LIST: IdiomItem[] = [
  { idiom: "Once in a blue moon", category: "Colours", meaning: "Very rarely", hindi: "कभी-कभार, ईद का चाँद", example: "He skips his morning vocab drill once in a blue moon.", examTag: "SSC CGL / CHSL" },
  { idiom: "Out of the blue", category: "Colours", meaning: "Completely unexpectedly", hindi: "अचानक, बिना किसी संकेत के", example: "The exam date changed out of the blue.", examTag: "SSC CPO" },
  { idiom: "Red tape", category: "Colours", meaning: "Excessive official rules and delays", hindi: "लालफीताशाही, सरकारी देरी", example: "Digital portals reduced bureaucratic red tape.", examTag: "SSC CGL Tier 2" },
  { idiom: "Green with envy", category: "Colours", meaning: "Very jealous", hindi: "ईर्ष्या से भर जाना", example: "His rival turned green with envy after the result.", examTag: "SSC MTS" },
  { idiom: "White elephant", category: "Colours", meaning: "Expensive but useless possession", hindi: "महँगी पर बेकार चीज़", example: "The unused stadium became a white elephant.", examTag: "SSC CGL / CDS" },
  { idiom: "Black sheep", category: "Animals", meaning: "Disgraceful member of a group", hindi: "परिवार या समूह का बदनाम सदस्य", example: "He was labelled the black sheep for ignoring rules.", examTag: "SSC CHSL" },
  { idiom: "Crocodile tears", category: "Animals", meaning: "False or insincere grief", hindi: "घड़ियाली आँसू, झूठा दुख", example: "Stop shedding crocodile tears over avoidable errors.", examTag: "SSC MTS / GD" },
  { idiom: "Let the cat out of the bag", category: "Animals", meaning: "Reveal a secret accidentally", hindi: "अनजाने में राज़ खोल देना", example: "Mohit accidentally let the cat out of the bag.", examTag: "SSC CGL" },
  { idiom: "Kill two birds with one stone", category: "Animals", meaning: "Achieve two goals with one action", hindi: "एक तीर से दो शिकार", example: "Reading editorials kills two birds: RC and GK.", examTag: "SSC CHSL" },
  { idiom: "Hold your horses", category: "Animals", meaning: "Be patient; slow down", hindi: "धीरज रखो, जल्दबाज़ी मत करो", example: "Hold your horses until the official notice drops.", examTag: "SSC CPO" },
  { idiom: "Cost an arm and a leg", category: "Body Parts", meaning: "Very expensive", hindi: "बहुत ज़्यादा महँगा होना", example: "Private coaching can cost an arm and a leg.", examTag: "SSC CGL" },
  { idiom: "Cold feet", category: "Body Parts", meaning: "Sudden nervousness before an event", hindi: "ऐन वक्त पर घबरा जाना", example: "She got cold feet before the skill test.", examTag: "IBPS / SSC" },
  { idiom: "Keep an eye on", category: "Body Parts", meaning: "Watch carefully", hindi: "ध्यान रखना, नज़र रखना", example: "Keep an eye on the countdown timer during CBT.", examTag: "SSC MTS" },
  { idiom: "Turn a deaf ear", category: "Body Parts", meaning: "Ignore advice or requests", hindi: "अनसुना कर देना", example: "He turned a deaf ear to revision advice.", examTag: "SSC CHSL" },
  { idiom: "Break a leg", category: "Body Parts", meaning: "Good luck (informal encouragement)", hindi: "शुभकामनाएँ देना", example: "Break a leg in tomorrow's Tier 2 exam!", examTag: "SSC CGL" },
  { idiom: "Burn the midnight oil", category: "Human Nature", meaning: "Study or work late into the night", hindi: "देर रात तक मेहनत करना", example: "Toppers burn the midnight oil before mains.", examTag: "SSC CGL / CHSL" },
  { idiom: "Bite the bullet", category: "Human Nature", meaning: "Face a tough situation bravely", hindi: "मुश्किल काम को हिम्मत से करना", example: "Bite the bullet and tackle geometry daily.", examTag: "SSC CGL Tier 2" },
  { idiom: "Gift of the gab", category: "Human Nature", meaning: "Ability to speak persuasively", hindi: "प्रभावशाली बोलने की कला", example: "Interviewers appreciate candidates with the gift of the gab.", examTag: "SSC CPO / CDS" },
  { idiom: "A piece of cake", category: "Situations", meaning: "Very easy task", hindi: "बेहद आसान काम", example: "Active voice rules feel like a piece of cake now.", examTag: "SSC MTS / GD" },
  { idiom: "Break the ice", category: "Situations", meaning: "Initiate conversation in awkward silence", hindi: "चुप्पी तोड़ना, बातचीत शुरू करना", example: "A quick icebreaker helped break the ice.", examTag: "SSC CGL / IBPS" },
  { idiom: "Blessing in disguise", category: "Situations", meaning: "Good outcome disguised as a setback", hindi: "बुराई में छिपी भलाई", example: "The postponed date proved a blessing in disguise.", examTag: "SSC CHSL" },
  { idiom: "Spill the beans", category: "Situations", meaning: "Disclose secret information", hindi: "राज़ उगल देना", example: "Someone spilled the beans before the launch.", examTag: "SSC CGL" },
  { idiom: "Hit the nail on the head", category: "Situations", meaning: "Describe a problem accurately", hindi: "सटीक बात कहना", example: "Her mock analysis hit the nail on the head.", examTag: "SSC CGL" },
  { idiom: "Under the weather", category: "Situations", meaning: "Feeling slightly unwell", hindi: "तबीयत थोड़ी खराब होना", example: "He felt under the weather on Sunday morning.", examTag: "SSC MTS" },
];

export const OWS_LIST: OwsItem[] = [
  { term: "Altruist", category: "People", meaning: "One who works selflessly for the welfare of others", hindi: "परोपकारी व्यक्ति", examTag: "SSC CGL" },
  { term: "Polyglot", category: "People", meaning: "A person who knows and speaks several languages", hindi: "बहुभाषी व्यक्ति", examTag: "SSC CHSL" },
  { term: "Stoic", category: "People", meaning: "Indifferent to both pleasure and pain", hindi: "सुख-दुख में समभाव रहने वाला", examTag: "SSC CGL Tier 2" },
  { term: "Misanthrope", category: "People", meaning: "One who hates humankind", hindi: "मानव-द्वेषी", examTag: "SSC CPO" },
  { term: "Philanthropist", category: "People", meaning: "A lover of mankind who donates generously", hindi: "मानवतावादी दानी", examTag: "SSC CGL" },
  { term: "Octogenarian", category: "People", meaning: "A person aged between 80 and 89 years", hindi: "80 से 89 वर्ष का व्यक्ति", examTag: "SSC CHSL" },
  { term: "Democracy", category: "Government (-cracy)", meaning: "Government by the people", hindi: "लोकतंत्र", examTag: "SSC MTS" },
  { term: "Autocracy", category: "Government (-cracy)", meaning: "Government by one person with absolute power", hindi: "तानाशाही / एकतंत्र", examTag: "SSC CGL" },
  { term: "Oligarchy", category: "Government (-cracy)", meaning: "Government run by a small group of powerful people", hindi: "अल्पतंत्र", examTag: "SSC CGL Tier 2" },
  { term: "Plutocracy", category: "Government (-cracy)", meaning: "Government by the wealthy", hindi: "धनिकतंत्र", examTag: "SSC CPO" },
  { term: "Bureaucracy", category: "Government (-cracy)", meaning: "Government run by non-elected state officials", hindi: "नौकरशाही", examTag: "SSC CHSL" },
  { term: "Theocracy", category: "Government (-cracy)", meaning: "Government guided by religious authority", hindi: "धर्मतंत्र", examTag: "SSC CGL" },
  { term: "Regicide", category: "Killings (-cide)", meaning: "The killing of a king or monarch", hindi: "राजहत्या", examTag: "SSC CGL" },
  { term: "Matricide", category: "Killings (-cide)", meaning: "The killing of one's own mother", hindi: "मातृहत्या", examTag: "SSC CHSL" },
  { term: "Patricide", category: "Killings (-cide)", meaning: "The killing of one's own father", hindi: "पितृहत्या", examTag: "SSC CPO" },
  { term: "Fratricide", category: "Killings (-cide)", meaning: "The killing of one's brother or sister", hindi: "भ्रातृहत्या", examTag: "SSC CGL" },
  { term: "Genocide", category: "Killings (-cide)", meaning: "Deliberate killing of a large ethnic or national group", hindi: "नरसंहार", examTag: "SSC CGL Tier 2" },
  { term: "Acrophobia", category: "Phobia & Mania", meaning: "Extreme fear of heights", hindi: "ऊँचाई से डर", examTag: "SSC CHSL" },
  { term: "Claustrophobia", category: "Phobia & Mania", meaning: "Fear of enclosed or small spaces", hindi: "बंद जगह का डर", examTag: "SSC CGL" },
  { term: "Bibliomania", category: "Phobia & Mania", meaning: "Excessive obsession with collecting books", hindi: "किताबें जमा करने का जुनून", examTag: "SSC CPO" },
  { term: "Kleptomania", category: "Phobia & Mania", meaning: "Irresistible urge to steal", hindi: "चोरी करने की मानसिक लत", examTag: "SSC CGL" },
  { term: "Ornithology", category: "Study (-logy)", meaning: "Scientific study of birds", hindi: "पक्षी विज्ञान", examTag: "SSC CGL / RRB" },
  { term: "Entomology", category: "Study (-logy)", meaning: "Scientific study of insects", hindi: "कीट विज्ञान", examTag: "SSC CHSL" },
  { term: "Philology", category: "Study (-logy)", meaning: "Study of language history and literary texts", hindi: "भाषाशास्त्र", examTag: "SSC CGL Tier 2" },
];

export const PHRASAL_VERBS_LIST: PhrasalVerbItem[] = [
  { root: "Give", verb: "Give up", meaning: "Quit or surrender", hindi: "हार मान लेना / छोड़ देना", example: "Never give up after one tough mock." },
  { root: "Give", verb: "Give in", meaning: "Reluctantly agree or yield", hindi: "दबाव में झुक जाना", example: "They refused to give in to panic." },
  { root: "Put", verb: "Put off", meaning: "Postpone to a later time", hindi: "टाल देना / स्थगित करना", example: "Do not put off your revision till Sunday." },
  { root: "Put", verb: "Put up with", meaning: "Tolerate patiently", hindi: "सहन करना", example: "Students put up with long commutes." },
  { root: "Call", verb: "Call off", meaning: "Cancel an event or strike", hindi: "रद्द कर देना", example: "The rally was called off due to rain." },
  { root: "Call", verb: "Call on", meaning: "Visit formally or invite to speak", hindi: "मुलाकात करना / निवेदन करना", example: "The officer called on local schools." },
  { root: "Look", verb: "Look up to", meaning: "Admire and respect", hindi: "आदर करना, आदर्श मानना", example: "Juniors look up to disciplined toppers." },
  { root: "Look", verb: "Look into", meaning: "Investigate or examine", hindi: "जाँच-पड़ताल करना", example: "The board will look into the objection." },
  { root: "Break", verb: "Break down", meaning: "Stop functioning / lose control", hindi: "खराब होना / टूट जाना", example: "The bus broke down near the centre." },
  { root: "Break", verb: "Break out", meaning: "Start suddenly (fire, war, epidemic)", hindi: "अचानक भड़कना / फैलना", example: "A fire broke out in the warehouse." },
  { root: "Take", verb: "Take after", meaning: "Resemble an older family member", hindi: "शक्ल/स्वभाव में किसी के जैसा होना", example: "Riya takes after her mother." },
  { root: "Take", verb: "Take over", meaning: "Assume control of", hindi: "कार्यभार / नियंत्रण संभालना", example: "A new director took over yesterday." },
  { root: "Bring", verb: "Bring up", meaning: "Raise a child or mention a topic", hindi: "पालन-पोषण करना / मुद्दा उठाना", example: "She brought up an important grammar doubt." },
  { root: "Bring", verb: "Bring about", meaning: "Cause something to happen", hindi: "बदलाव लाना", example: "Daily reading brings about lasting fluency." },
  { root: "Get", verb: "Get over", meaning: "Recover from illness or setback", hindi: "उबर जाना", example: "It took a week to get over the fever." },
  { root: "Get", verb: "Get through", meaning: "Pass an exam or succeed", hindi: "परीक्षा पास करना / सफल होना", example: "Consistent revision helps you get through Tier 2." },
];

export const CONFUSING_PAIRS_LIST: ConfusingPair[] = [
  { wordA: "Accept", meaningA: "To receive willingly", hindiA: "स्वीकार करना", wordB: "Except", meaningB: "Excluding / apart from", hindiB: "सिवाय / छोड़कर", example: "All candidates accepted the rules except one." },
  { wordA: "Affect", meaningA: "Verb: to influence", hindiA: "प्रभावित करना (क्रिया)", wordB: "Effect", meaningB: "Noun: a result", hindiB: "प्रभाव / परिणाम (संज्ञा)", example: "Sleep affects memory; its effect shows in mocks." },
  { wordA: "Allusion", meaningA: "An indirect reference", hindiA: "परोक्ष संकेत", wordB: "Illusion", meaningB: "A false visual belief", hindiB: "भ्रम / माया", example: "Mirages are optical illusions, not allusions." },
  { wordA: "Beside", meaningA: "Next to / at the side of", hindiA: "बगल में", wordB: "Besides", meaningB: "In addition to", hindiB: "के अलावा", example: "Besides Maths, he sits beside the window to read." },
  { wordA: "Complement", meaningA: "Completes or pairs well with", hindiA: "पूरक होना", wordB: "Compliment", meaningB: "A polite expression of praise", hindiB: "प्रशंसा / बधाई", example: "Vocab complements RC; praise is a compliment." },
  { wordA: "Elicit", meaningA: "To draw out a response", hindiA: "बाहर निकालना (जवाब)", wordB: "Illicit", meaningB: "Illegal or forbidden", hindiB: "अवैध / गैर-कानूनी", example: "The query elicited facts about illicit trade." },
  { wordA: "Ensure", meaningA: "Make certain something happens", hindiA: "सुनिश्चित करना", wordB: "Insure", meaningB: "Protect via insurance policy", hindiB: "बीमा कराना", example: "Ensure your JPG is valid; insure your vehicle." },
  { wordA: "Lay", meaningA: "To put something down (needs object)", hindiA: "रखना (सकर्मक)", wordB: "Lie", meaningB: "To recline or rest (no object)", hindiB: "लेटना / झूठ बोलना", example: "Lay the book on the desk, then lie down." },
  { wordA: "Loose", meaningA: "Not tight; free", hindiA: "ढीला", wordB: "Lose", meaningB: "Misplace or fail to win", hindiB: "खोना / हारना", example: "Tie loose laces so you do not lose balance." },
  { wordA: "Principal", meaningA: "Head of school / main sum", hindiA: "प्रधानाचार्य / मूलधन", wordB: "Principle", meaningB: "Moral rule or law", hindiB: "सिद्धांत / नियम", example: "The principal stands by strict principles." },
  { wordA: "Stationary", meaningA: "Not moving; still", hindiA: "स्थिर / रुका हुआ", wordB: "Stationery", meaningB: "Pens, paper, notebooks", hindiB: "लेखन सामग्री", example: "Buy stationery while the train is stationary." },
  { wordA: "Weather", meaningA: "Climate/rain/heat conditions", hindiA: "मौसम", wordB: "Whether", meaningB: "Expresses doubt/choice", hindiB: "चाहे / कि क्या", example: "Check whether the weather allows travel." },
];

export const GRAMMAR_RULES_DAILY: GrammarRuleCard[] = [
  {
    title: "Scarcely / Hardly ... when",
    rule: "Always pair 'Hardly' or 'Scarcely' with 'when / before', never 'than'. Also apply inversion after opening with Hardly/Scarcely.",
    wrong: "Hardly had I reached home than the rain started.",
    right: "Hardly had I reached home when the rain started.",
    hindiTip: "Hardly/Scarcely ke saath hamesha 'when' aata hai, 'than' nahi!",
    blogSlug: "english-120-rules-of-grammar-master-notes",
  },
  {
    title: "No sooner ... than",
    rule: "Pair 'No sooner' strictly with 'than' (not 'when' or 'then'), and invert the helping verb before the subject.",
    wrong: "No sooner did the bell ring when students rushed out.",
    right: "No sooner did the bell ring than students rushed out.",
    hindiTip: "No sooner ke saath 'than' + helping verb subject se pehle.",
    blogSlug: "english-adverb-rules-inversion-usage",
  },
  {
    title: "Lest ... should",
    rule: "'Lest' carries a negative meaning itself. Use 'should' (or base verb) and NEVER add 'not' inside the same clause.",
    wrong: "Revise daily lest you should not forget the formulas.",
    right: "Revise daily lest you should forget the formulas.",
    hindiTip: "Lest mein pehle se 'na' chhupa hota hai — dubara 'not' mat lagao.",
    blogSlug: "english-modals-auxiliaries-rules-usage",
  },
  {
    title: "Prefer ... to",
    rule: "With 'prefer', 'senior', 'junior', 'superior', 'inferior', and 'prior', use preposition 'to' instead of 'than'.",
    wrong: "She prefers mock tests than passive reading.",
    right: "She prefers mock tests to passive reading.",
    hindiTip: "Prefer / Junior / Senior / Prior → hamesha 'to' lagao.",
    blogSlug: "english-preposition-rules-fixed-prepositions",
  },
  {
    title: "A number of vs The number of",
    rule: "'A number of' + plural noun takes a PLURAL verb. 'The number of' + plural noun takes a SINGULAR verb.",
    wrong: "The number of applicants are rising every year.",
    right: "The number of applicants is rising every year.",
    hindiTip: "'A number of' = plural verb | 'The number of' = singular verb.",
    blogSlug: "english-noun-rules-types-usage",
  },
  {
    title: "Since vs For (Perfect Tenses)",
    rule: "Use 'since' for a fixed starting point (2020, Monday, morning). Use 'for' for a total duration (two hours, five days).",
    wrong: "He has been practising typing since three months.",
    right: "He has been practising typing for three months.",
    hindiTip: "Point of time = since | Period/Duration = for.",
    blogSlug: "english-tenses-rules-structures-usage",
  },
];

export const FALLBACK_QUIZ_QUESTIONS: LiveEnglishQuestion[] = [
  {
    id: "fb-1",
    topicTitle: "Synonym",
    topicSlug: "ssc-synonym",
    questionText: "Select the most appropriate synonym of the word \"Abate\".",
    options: ["Intensify", "Subside", "Escalate", "Provoke"],
    correctIndex: 1,
    explanation: "'Abate' means to become less intense or severe. 'Subside' is its exact synonym; the others mean increase.",
    examTag: "SSC CGL Practice",
    difficulty: "medium",
  },
  {
    id: "fb-2",
    topicTitle: "One Word Substitution",
    topicSlug: "ssc-one-word-substitution",
    questionText: "Choose the one-word substitute for: \"One who knows and speaks several languages.\"",
    options: ["Altruist", "Stoic", "Polyglot", "Iconoclast"],
    correctIndex: 2,
    explanation: "'Poly' = many, 'glot' = tongue/language. A polyglot speaks multiple languages.",
    examTag: "SSC CHSL Practice",
    difficulty: "easy",
  },
  {
    id: "fb-3",
    topicTitle: "Idioms and Phrases",
    topicSlug: "ssc-idioms-and-phrases",
    questionText: "What does the idiom \"Burn the midnight oil\" mean?",
    options: ["Waste money carelessly", "Work or study late into the night", "Cause an accidental fire", "Give up early"],
    correctIndex: 1,
    explanation: "The idiom refers to putting in late-night effort studying or working.",
    examTag: "SSC MTS Practice",
    difficulty: "easy",
  },
  {
    id: "fb-4",
    topicTitle: "Common Error",
    topicSlug: "ssc-common-error",
    questionText: "Identify the grammatically correct sentence.",
    options: [
      "Hardly had he arrived than the test began.",
      "No sooner did he arrive when the test began.",
      "Hardly had he arrived when the test began.",
      "She prefers tea than coffee.",
    ],
    correctIndex: 2,
    explanation: "'Hardly/Scarcely' takes 'when', 'No sooner' takes 'than', and 'prefer' takes 'to'.",
    examTag: "SSC CPO Practice",
    difficulty: "medium",
  },
  {
    id: "fb-5",
    topicTitle: "Antonym",
    topicSlug: "ssc-antonym",
    questionText: "Select the most appropriate antonym of the word \"Ephemeral\".",
    options: ["Fleeting", "Transient", "Perennial", "Momentary"],
    correctIndex: 2,
    explanation: "'Ephemeral' means short-lived; 'Perennial' means lasting for a long or infinite time.",
    examTag: "SSC CGL Tier 2",
    difficulty: "medium",
  },
];

export const ENGLISH_STUDIO_FAQS = [
  {
    q: "Is the SSCZone English section completely free to use?",
    a: "Yes. Daily vocabulary with Hindi meanings, audio pronunciation, editorial reading comprehension passages with quizzes, idioms, one-word substitution, phrasal verbs, confusing pairs, and all linked PYQ practice banks are 100% free with zero login walls.",
  },
  {
    q: "How does the Tap-Any-Word Editorial & RC reader work?",
    a: "Highlighted vocabulary words inside each passage are interactive. Click or tap any highlighted word to see its Devanagari pronunciation, Hindi meaning, synonyms/antonyms, and Hinglish memory trick right inline without leaving the passage.",
  },
  {
    q: "How should I revise daily words for SSC CGL, CHSL & Bank exams?",
    a: "Click 'Save' on difficult words, idioms, or OWS items. They are stored privately inside your browser's Saved Revision Notebook so you can review them on Day 1, Day 3, and Day 7 and mark mastered items off.",
  },
  {
    q: "Where do the live 5-Question Quiz & Topic Banks come from?",
    a: "They connect directly to SSCZone's live Supabase English question bank covering 7,300+ active PYQs and MCQs across Cloze Test, Reading Comprehension, Synonyms, Antonyms, Idioms, OWS, Common Error, Voice, Narration, and Para Jumbles.",
  },
];
