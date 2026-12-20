export type ResizerDocType = "photo" | "signature" | "thumb" | "declaration" | "postcard";

export interface DocumentSpec {
  id: ResizerDocType;
  label: string;
  shortLabel: string;
  widthPx: number;
  heightPx: number;
  physicalLabel?: string;
  ratioLabel: string;
  minKb: number;
  maxKb: number;
  format: "JPG";
  filename: string;
  bgHint: string;
  defaultFitMode: "cover" | "contain";
  guideType: "face" | "box" | "thumb" | "doc";
  supportsInkBoost?: boolean;
  supportsNameDate?: boolean;
  checklist: string[];
  guidelines: string[];
  copyText?: {
    title: string;
    body: string;
    note: string;
  };
}

export interface ResizerFaqItem {
  q: string;
  a: string;
}

export interface ExamErrorItem {
  err: string;
  fix: string;
}

export interface ExamChecklistItem {
  ok: boolean;
  text: string;
}

export interface ExamResizerPreset {
  id: string;
  href: string;
  name: string;
  fullTitle: string;
  shortCode: string;
  authority: string;
  portalName: string;
  portalUrl: string;
  category: "Postal" | "SSC" | "Railways" | "Banking" | "UPSC" | "Medical" | "Engineering" | "Custom";
  accentClass: string;
  badgeBg: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  heroSummary: string;
  verificationNote: string;
  livePhotoNote?: string;
  documents: DocumentSpec[];
  rejectionChecklist: ExamChecklistItem[];
  errorsAndFixes: ExamErrorItem[];
  quickGuide: {
    badge: string;
    heading: string;
    items: string[];
    note: string;
  };
  faqs: ResizerFaqItem[];
  /** Backward-compatible shortcuts used in cards/tables */
  photo: DocumentSpec;
  signature: DocumentSpec;
}

function withShortcuts(
  data: Omit<ExamResizerPreset, "photo" | "signature">
): ExamResizerPreset {
  const photo = data.documents.find((d) => d.id === "photo") || data.documents[0];
  const signature = data.documents.find((d) => d.id === "signature") || data.documents[1] || data.documents[0];
  return { ...data, photo, signature };
}

export const EXAM_RESIZER_PRESETS: ExamResizerPreset[] = [
  /* ── 1. INDIA POST GDS ──────────────────────────────────────────────── */
  withShortcuts({
    id: "india-post-gds",
    href: "/toolkit/india-post-gds",
    name: "Post Office GDS",
    fullTitle: "India Post GDS Photo & Signature Resizer",
    shortCode: "GDS",
    authority: "India Post (Department of Posts)",
    portalName: "indiapostgdsonline.gov.in",
    portalUrl: "https://indiapostgdsonline.gov.in",
    category: "Postal",
    accentClass: "from-rose-700 via-red-600 to-amber-600",
    badgeBg: "bg-rose-600",
    seoTitle: "India Post GDS Photo & Signature Resizer 2026 (320×400 px, 30–100 KB)",
    seoDescription:
      "Free India Post GDS Photo & Signature Resizer on SSCZone. Resize GDS photo to 320×400 px (30–100 KB) and signature to 300×120 px (20–100 KB) JPG with exact KB slider, Name & Date strip, Clean White Ink Boost, and 100% browser privacy.",
    keywords: [
      "India Post GDS Photo Resizer",
      "Post Office GDS Photo and Signature Resizer",
      "India Post GDS Photo Size 320x400",
      "India Post GDS Photo 30 to 100 KB",
      "India Post GDS Signature 300x120 20 to 100 KB",
      "Gramin Dak Sevak Photo Resize Online",
      "GDS Photo Name and Date Generator",
      "GDS Signature Clean White Background",
      "Post Office GDS Form Photo Converter JPG",
      "India Post GDS Photo Upload Rules 2026",
    ],
    heroSummary:
      "Resize, crop, enhance, and hit exact KB limits for India Post GDS photo (320×400 px, 30–100 KB) and signature (300×120 px, 20–100 KB) JPG uploads.",
    verificationNote:
      "Always verify the latest India Post GDS notification at indiapostgdsonline.gov.in before final form submission. Output checks dimensions, file size, and JPG format; check face coverage, background, and signature legibility yourself.",
    documents: [
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "320×400 px · 30–100 KB",
        widthPx: 320,
        heightPx: 400,
        ratioLabel: "4:5",
        minKb: 30,
        maxKb: 100,
        format: "JPG",
        filename: "india_post_gds_photo_320x400.jpg",
        bgHint: "Plain white or light-colored background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: [
          "Face clearly visible (70–80% frame coverage)",
          "Plain white or light-colored background",
          "No cap, dark glasses, or harsh shadows",
        ],
        guidelines: [
          "Recent color passport-size photograph (not older than 3–6 months).",
          "Plain white or light-colored background with even frontal lighting.",
          "Look straight at the camera with neutral expression and both ears visible.",
          "Do not upload selfies, cropped group photos, or blurred scans.",
        ],
      },
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "300×120 px · 20–100 KB",
        widthPx: 300,
        heightPx: 120,
        ratioLabel: "5:2",
        minKb: 20,
        maxKb: 100,
        format: "JPG",
        filename: "india_post_gds_signature_300x120.jpg",
        bgHint: "Black or blue ink on clean white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: [
          "Signed naturally with black or blue ink pen",
          "Clean unruled white paper background",
          "No block/all-caps letters or digital font sign",
        ],
        guidelines: [
          "Sign cleanly on unruled white paper using a black or blue ballpoint pen.",
          "Photograph straight from above under good light (use Clean White Boost if paper looks gray).",
          "Signatures in ALL CAPITAL letters or typed digital fonts may be rejected.",
          "Keep comfortable white margin around the ink so no strokes get clipped.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Plain white / light wall with soft frontal lighting" },
      { ok: true, text: "Both ears & face occupying ~70–80% of frame" },
      { ok: true, text: "Running-hand signature in black or blue pen" },
      { ok: false, text: "Selfies, tilted angles, shadows, or patterned curtains" },
      { ok: false, text: "Caps, dark sunglasses, or heavily edited filters" },
      { ok: false, text: "ALL CAPITAL letters or typed digital font signature" },
    ],
    errorsAndFixes: [
      {
        err: "“Photo size should be between 30 KB and 100 KB”",
        fix: "Keep 'Auto-match target KB' checked and slide Target Size to 45–65 KB, then re-download JPG.",
      },
      {
        err: "“Signature size must be 20 KB to 100 KB”",
        fix: "Clean white signatures often fall under 20 KB raw. Select Signature mode with Auto-match target KB ON and pick 35–50 KB.",
      },
      {
        err: "“Invalid file format / only JPG allowed”",
        fix: "Upload your PNG, WebP, or WhatsApp screenshot here — export is always strict JPG.",
      },
      {
        err: "“Photo looks stretched or cropped awkwardly”",
        fix: "Drag inside the preview frame to center your face inside the dashed oval, or use 'Fit Inside' for full signatures.",
      },
      {
        err: "“Signature paper looks gray or shadowed”",
        fix: "Tap 'Clean White Paper & Dark Ink Boost' to make the paper pure white and ink sharp like a scanner.",
      },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "India Post GDS Photo & Signature Pro Tips",
      items: [
        "Passport Photo: Plain white or light background, 320×400 px (4:5 ratio), strictly 30–100 KB JPG. Avoid caps, sunglasses, and selfies.",
        "Signature: Clean unruled white paper using black or blue ballpoint pen, 300×120 px (5:2 ratio), strictly 20–100 KB JPG.",
        "Exact KB Targeting: Use the slider, −5 / +5 buttons, or Quick Set chips (e.g., 50 KB) — download matches your chosen size cleanly.",
        "Mobile Scan Cleanup: Tap Clean White Paper & Dark Ink Boost to brighten gray or yellowish phone-camera shadows.",
        "100% Browser Private: Images never leave your device and are never uploaded to any external server.",
      ],
      note: "Always cross-check the latest official notice on indiapostgdsonline.gov.in before final form submission.",
    },
    faqs: [
      {
        q: "What is the exact photo size for India Post GDS 2026 online form?",
        a: "Standard India Post GDS settings are 320 × 400 pixels (4:5 portrait ratio), JPG/JPEG format, and file size between 30 KB and 100 KB with a plain white or light-colored background. Always verify against the latest indiapostgdsonline.gov.in notification before final submission.",
      },
      {
        q: "What is the required signature size for Post Office GDS?",
        a: "The signature should be 300 × 120 pixels (5:2 landscape ratio), JPG/JPEG format, between 20 KB and 100 KB, signed naturally with a black or blue ink pen on plain white unruled paper.",
      },
      {
        q: "Why does my India Post GDS photo stay under 30 KB or signature under 20 KB?",
        a: "Clean white-background images at 320×400 px or 300×120 px often compress to only 8–22 KB even at 99% JPEG quality. Enable 'Auto-match target KB' and choose your desired value (for example 45 KB or 60 KB) — our tool safely adds a JFIF comment segment without reducing sharpness.",
      },
      {
        q: "How do I reduce my GDS photo or signature KB size down to 30 KB or 50 KB?",
        a: "Upload your image, use the Target File Size slider (or tap a Quick Set chip like 30 KB, 50 KB, or type an exact KB number), and our 12-step binary-search compressor hits your chosen size cleanly.",
      },
      {
        q: "Are my personal photos and signatures uploaded to SSCZone servers?",
        a: "Never. 100% of cropping, enhancement, compression, and download happens privately inside your own browser using HTML5 Canvas.",
      },
      {
        q: "Can I add my Name and Date of Photo (DOP) on my GDS image?",
        a: "Yes! Switch to the 'Add Name & Date' tab, enter your full name, pick the photo date, and choose a white or dark bottom strip. The final JPG automatically stays within 30–100 KB.",
      },
      {
        q: "How can I make a dark mobile photo of my signature look like a clean scan?",
        a: "Click the one-tap 'Clean White Paper & Dark Ink Boost' button after uploading your signature to brighten gray/yellow paper shadows to pure white while keeping ink sharp.",
      },
      {
        q: "Is PNG or HEIC accepted on the India Post GDS portal?",
        a: "No, only JPG/JPEG is accepted. Upload PNG, WebP, or BMP here and it converts automatically to compliant JPG. For iPhone HEIC photos, convert to JPG first if your browser cannot decode HEIC.",
      },
      {
        q: "Are selfies, sunglasses, or caps allowed in GDS photos?",
        a: "Selfies, caps, dark sunglasses, and harsh shadows are commonly rejected. Use a plain light wall, front-facing pose, and ~70–80% face coverage.",
      },
      {
        q: "Can I upload a signature written in ALL CAPITAL letters?",
        a: "Avoid all-caps/block letters or digital typed fonts. Sign naturally in running handwriting with a blue or black ballpoint pen.",
      },
      {
        q: "Does this tool add any watermark or require login?",
        a: "No — completely free with zero watermarks, zero login, and unlimited downloads on Android, iPhone, and desktop.",
      },
      {
        q: "Where can I resize photos for SSC, RRB, IBPS, UPSC, or NEET?",
        a: "Visit our All Exam Resizers hub (/toolkit/resizer) or click 'Change' next to Selected Exam to jump to dedicated individual pages for every major exam.",
      },
    ],
  }),

  /* ── 2. SSC CGL ─────────────────────────────────────────────────────── */
  withShortcuts({
    id: "ssc-cgl",
    href: "/toolkit/resizer/ssc-cgl",
    name: "SSC CGL",
    fullTitle: "SSC CGL Photo & Signature Resizer",
    shortCode: "CGL",
    authority: "Staff Selection Commission",
    portalName: "ssc.gov.in",
    portalUrl: "https://ssc.gov.in",
    category: "SSC",
    accentClass: "from-blue-800 via-blue-600 to-indigo-700",
    badgeBg: "bg-blue-600",
    seoTitle: "SSC CGL Photo & Signature Resizer 2026 (20–50 KB & 10–20 KB)",
    seoDescription:
      "Free SSC CGL Photo & Signature Resizer for ssc.gov.in. Resize signature to 4×2 cm (10–20 KB) & passport photo to 3.5×4.5 cm (20–50 KB) JPG with live photo rules, Clean White Ink Boost, and zero server upload.",
    keywords: [
      "SSC CGL Photo Resizer",
      "SSC CGL Signature Resizer 10 to 20 KB",
      "SSC CGL Signature Size 4x2 cm 6x2 cm",
      "SSC CGL Photo 20 to 50 KB 3.5x4.5 cm",
      "ssc.gov.in Signature Upload Resize",
      "SSC CGL Live Photo Guidelines 2026",
    ],
    heroSummary:
      "Format your SSC CGL signature strictly to 10–20 KB (4.0×2.0 cm / 400×200 px) and passport photo to 20–50 KB (3.5×4.5 cm / 350×450 px) JPG — 100% private.",
    livePhotoNote:
      "SSC OTR Portal (ssc.gov.in) now requires a LIVE webcam/mobile photo capture during form filling — keep no spectacles, no cap, and plain light background. Use our Signature preset to resize your scanned signature strictly to 10–20 KB (and Photo preset whenever a scanned file is needed).",
    verificationNote:
      "Always verify latest SSC CGL instructions on ssc.gov.in. Signature must be 10–20 KB in JPG/JPEG (horizontal 4×2 cm or 6×2 cm ratio depending on the active form module).",
    documents: [
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "4.0×2.0 cm · 10–20 KB",
        widthPx: 400,
        heightPx: 200,
        physicalLabel: "4.0 × 2.0 cm",
        ratioLabel: "2:1",
        minKb: 10,
        maxKb: 20,
        format: "JPG",
        filename: "ssc_cgl_signature_10to20kb.jpg",
        bgHint: "Black or dark blue ink on plain white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: [
          "File size strictly between 10 KB and 20 KB",
          "Horizontal running-hand signature (no ALL CAPS)",
          "Crisp black/dark blue ink on white paper",
        ],
        guidelines: [
          "Sign horizontally in running hand on clean unruled white paper using black or dark blue ink.",
          "File size must be strictly between 10 KB and 20 KB in JPG/JPEG format.",
          "Blurred, miniature, tilted, or upside-down signatures cause instant SSC form rejection.",
          "Keep comfortable white padding so letters are not cropped at the borders.",
        ],
      },
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "3.5×4.5 cm · 20–50 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ssc_cgl_photo_20to50kb.jpg",
        bgHint: "Plain white or light-colored background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: [
          "NO spectacles (even power glasses), goggles, or caps",
          "Full frontal face with both ears visible",
          "File size strictly 20 KB to 50 KB JPG",
        ],
        guidelines: [
          "On ssc.gov.in, live webcam capture is primarily used during application submission.",
          "If uploading a scanned passport photo, keep it 3.5 × 4.5 cm and 20–50 KB in JPG format.",
          "Remove prescription spectacles, tinted glasses, caps, and face masks completely.",
          "Name & date printed on photo is no longer required by SSC.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Signature strictly 10–20 KB JPG in horizontal orientation" },
      { ok: true, text: "Both ears visible, straight gaze, plain light background" },
      { ok: true, text: "Clean black or dark blue ink on unruled white paper" },
      { ok: false, text: "Wearing spectacles / power glasses or cap during capture" },
      { ok: false, text: "Miniature, blurred, sideways, or cropped signature" },
      { ok: false, text: "Signature below 10 KB or above 20 KB" },
    ],
    errorsAndFixes: [
      {
        err: "“Signature size must be between 10 KB and 20 KB”",
        fix: "Select Signature mode, keep Auto-match target KB ON, and set Target Size to 15 KB.",
      },
      {
        err: "“Signature appears blurry or miniature in SSC preview”",
        fix: "Crop tightly around the signature, use 'Fit Inside', and tap 'Clean White Paper & Dark Ink Boost'.",
      },
      {
        err: "“Live photo rejected for spectacles / lighting”",
        fix: "Remove ALL eyewear (including regular power glasses), face a bright light, and keep a plain wall behind you.",
      },
      {
        err: "“Photo file size should be 20 KB to 50 KB”",
        fix: "Switch to Passport Photo mode and tap the 35 KB Quick Set chip for crisp compliant output.",
      },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "SSC CGL Upload Pro Tips",
      items: [
        "Signature (Most Critical): Horizontal 4.0×2.0 cm (400×200 px), strictly 10–20 KB JPG — aim for 15 KB for safest portal validation.",
        "Live Photo Capture: On ssc.gov.in, your photo is captured live via webcam/mobile camera — remove ALL spectacles (even power glasses) and caps.",
        "Scanned Backup Photo: If a form module requests a scanned photo, keep it 3.5×4.5 cm (350×450 px), 20–50 KB JPG with both ears visible.",
        "Sharp Ink Only: Use Clean White Paper & Dark Ink Boost to eliminate shadows from phone camera scans.",
      ],
      note: "Double-check active SSC CGL OTR and notification rules at ssc.gov.in before final submission.",
    },
    faqs: [
      {
        q: "What is the exact SSC CGL signature size in KB and cm?",
        a: "SSC CGL signature must be strictly between 10 KB and 20 KB in JPG/JPEG format with dimensions of 4.0 × 2.0 cm (approx. 400 × 200 px) or 6.0 × 2.0 cm as shown in your active form upload box.",
      },
      {
        q: "Is a scanned passport photo required on ssc.gov.in for SSC CGL 2026?",
        a: "The updated SSC portal (ssc.gov.in) uses live photo capture directly via webcam or mobile phone camera during application submission. However, if a form module asks for a scanned photo, keep it 20–50 KB and 3.5 × 4.5 cm in JPG.",
      },
      {
        q: "Are power reading spectacles allowed in SSC CGL photo?",
        a: "No! SSC strictly rejects photos with spectacles (including regular prescription glasses), sunglasses, caps, or hats. Take off all glasses during live capture or scanned photo shoot.",
      },
      {
        q: "Do I need to print my Name and Date on my SSC CGL photo?",
        a: "No, SSC discontinued the mandatory name-and-date strip on photos. Just keep the photo recent, well-lit, and front-facing against a plain background.",
      },
      {
        q: "Why does SSC reject miniature or blurred signatures?",
        a: "When you photograph a signature from too far away or under dim light, the strokes shrink and blur below 10 KB. Crop close, apply Clean White Ink Boost, and target 15 KB.",
      },
      {
        q: "Can I resize my SSC CGL signature on mobile without uploading to any server?",
        a: "Yes! Everything runs 100% locally in your mobile or desktop browser with zero server uploads and zero watermarks.",
      },
      {
        q: "What if my SSC CGL signature is 8 KB — will the portal accept it?",
        a: "No, files below 10 KB fail validation. Keep 'Auto-match target KB' enabled and set Target Size to 14–16 KB for guaranteed acceptance.",
      },
      {
        q: "Can I practice SSC CGL PYQs & mock tests on SSCZone too?",
        a: "Yes! Explore SSC CGL shift papers (/papers), topic-wise MCQs, Speed Tests (/speed-test), and Age Calculator (/toolkit/age-calculator) right on SSCZone.",
      },
    ],
  }),

  /* ── 3. SSC CHSL ────────────────────────────────────────────────────── */
  withShortcuts({
    id: "ssc-chsl",
    href: "/toolkit/resizer/ssc-chsl",
    name: "SSC CHSL",
    fullTitle: "SSC CHSL Photo & Signature Resizer",
    shortCode: "CHSL",
    authority: "Staff Selection Commission",
    portalName: "ssc.gov.in",
    portalUrl: "https://ssc.gov.in",
    category: "SSC",
    accentClass: "from-indigo-800 via-blue-600 to-cyan-600",
    badgeBg: "bg-indigo-600",
    seoTitle: "SSC CHSL Photo & Signature Resizer 2026 (20–50 KB & 10–20 KB)",
    seoDescription:
      "Resize your SSC CHSL (10+2) signature to 10–20 KB (4.0×2.0 cm) and passport photo to 20–50 KB (3.5×4.5 cm) JPG on ssc.gov.in rules. Instant exact KB control, Clean Ink Boost, 100% private.",
    keywords: [
      "SSC CHSL Photo Resizer",
      "SSC CHSL Signature Size 10 to 20 KB",
      "SSC CHSL Form Signature Converter",
      "SSC CHSL Photo 20 to 50 KB",
      "CHSL 10+2 Signature Upload Tool",
    ],
    heroSummary:
      "Prepare SSC CHSL (10+2) LDC/JSA/DEO signature (10–20 KB, 4×2 cm) and passport photo (20–50 KB, 3.5×4.5 cm) JPG cleanly in your browser.",
    livePhotoNote:
      "On ssc.gov.in, SSC CHSL applications use live webcam/mobile photo capture (no glasses, no cap, plain wall). Use Signature mode below for your strict 10–20 KB JPG upload.",
    verificationNote:
      "Verify exact upload rules inside the latest SSC CHSL notification PDF on ssc.gov.in.",
    documents: [
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "4.0×2.0 cm · 10–20 KB",
        widthPx: 400,
        heightPx: 200,
        physicalLabel: "4.0 × 2.0 cm",
        ratioLabel: "2:1",
        minKb: 10,
        maxKb: 20,
        format: "JPG",
        filename: "ssc_chsl_signature_10to20kb.jpg",
        bgHint: "Black or dark blue ink on plain white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: [
          "Strictly 10 KB to 20 KB JPG format",
          "Signed horizontally in running hand",
          "Clear white background with zero shadow",
        ],
        guidelines: [
          "Sign on clean unruled white paper with black or dark blue ink.",
          "Do not sign vertically, diagonally, or in ALL CAPITAL letters.",
          "Match 10–20 KB strictly before uploading to ssc.gov.in.",
        ],
      },
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "3.5×4.5 cm · 20–50 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ssc_chsl_photo_20to50kb.jpg",
        bgHint: "Plain white or light background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: [
          "No spectacles, goggles, or caps",
          "Even daylight lighting, both ears visible",
          "20–50 KB crisp JPG output",
        ],
        guidelines: [
          "ssc.gov.in captures live photo during application; keep this preset handy for scanned uploads.",
          "Keep background plain white/light and avoid selfies or side angles.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Horizontal signature strictly 10–20 KB JPG" },
      { ok: true, text: "Neutral front-facing pose without glasses or cap" },
      { ok: true, text: "Unruled white paper for signature scan" },
      { ok: false, text: "Wearing spectacles during live/scanned photo" },
      { ok: false, text: "Tiny unreadable signature or dark mobile shadow" },
      { ok: false, text: "Sideways/rotated image upload" },
    ],
    errorsAndFixes: [
      {
        err: "“File size should be 10 KB to 20 KB for signature”",
        fix: "Use Signature tab with Auto-match target KB ON and pick 15 KB for clean rejection-free upload.",
      },
      {
        err: "“Signature inverted or sideways”",
        fix: "Use the Rotate Left / Right 90° buttons until the signature sits horizontally left-to-right.",
      },
      {
        err: "“Paper looks yellow/dark from phone flash”",
        fix: "Tap 'Clean White Paper & Dark Ink Boost' to produce a pure white scan background.",
      },
      {
        err: "“Photo exceeds 50 KB limit”",
        fix: "Slide Target File Size down to 35 KB — binary-search compression keeps facial clarity crisp.",
      },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "SSC CHSL (10+2) Upload Pro Tips",
      items: [
        "Signature: 4.0×2.0 cm (400×200 px), strictly 10–20 KB JPG in horizontal running handwriting (black or dark blue pen).",
        "Photo Rules: Live camera capture is used on ssc.gov.in; scanned backup specs are 3.5×4.5 cm (350×450 px), 20–50 KB JPG.",
        "No Eyewear or Caps: Remove prescription glasses, tinted goggles, and caps completely during capture.",
        "Orientation Check: Use Rotate Left/Right 90° buttons if your mobile scan uploaded sideways.",
      ],
      note: "Always verify the latest SSC CHSL notification instructions on ssc.gov.in.",
    },
    faqs: [
      {
        q: "What is the exact SSC CHSL signature size and dimension?",
        a: "The signature must be in JPG/JPEG format, between 10 KB and 20 KB, with horizontal dimensions of 4.0 × 2.0 cm (400 × 200 px).",
      },
      {
        q: "How big should the SSC CHSL photo file be?",
        a: "While ssc.gov.in uses live photo capture, scanned SSC CHSL photo requirements are 20 KB to 50 KB, 3.5 × 4.5 cm (350 × 450 px), in JPG format.",
      },
      {
        q: "Can I rotate a sideways signature photo directly in this tool?",
        a: "Yes! Use the Rotate Left / Right 90° buttons right below the live preview before downloading.",
      },
      {
        q: "Should I sign in blue or black pen for SSC CHSL?",
        a: "Both black and dark blue ballpoint pens on plain unruled white paper are accepted. Avoid red, green, or smudged gel ink.",
      },
      {
        q: "Is my signature uploaded to SSCZone's server?",
        a: "Never — 100% of processing occurs privately inside your own browser.",
      },
      {
        q: "Can I use this for LDC, JSA, and DEO posts?",
        a: "Yes! SSC CHSL uses one common application form for LDC, JSA, and DEO posts.",
      },
      {
        q: "Why did my phone signature come out gray?",
        a: "Uneven room lighting tints white paper gray. Click 'Clean White Paper & Dark Ink Boost' to make the background pure white instantly.",
      },
      {
        q: "Where can I practice SSC CHSL typing & PYQs?",
        a: "Practice free on SSCZone Typing Test (/typing) and CHSL PYQ Shift Papers (/papers).",
      },
    ],
  }),

  /* ── 4. SSC GD CONSTABLE ────────────────────────────────────────────── */
  withShortcuts({
    id: "ssc-gd",
    href: "/toolkit/resizer/ssc-gd",
    name: "SSC GD Constable",
    fullTitle: "SSC GD Constable Photo & Signature Resizer",
    shortCode: "GD",
    authority: "Staff Selection Commission",
    portalName: "ssc.gov.in",
    portalUrl: "https://ssc.gov.in",
    category: "SSC",
    accentClass: "from-emerald-800 via-teal-600 to-cyan-700",
    badgeBg: "bg-emerald-600",
    seoTitle: "SSC GD Constable Photo & Signature Resizer 2026 (10–20 KB Sig)",
    seoDescription:
      "Free SSC GD Constable Photo & Signature Resizer for ssc.gov.in. Resize GD signature to 10–20 KB (4×2 cm) and photo to 20–50 KB (3.5×4.5 cm) JPG cleanly in your browser.",
    keywords: [
      "SSC GD Photo Resizer",
      "SSC GD Signature Size 10 to 20 KB",
      "SSC GD Constable Photo 20 to 50 KB",
      "SSC GD Live Photo Instructions",
      "BSF CISF CRPF Form Photo Resize",
    ],
    heroSummary:
      "Resize your SSC GD Constable (BSF, CISF, CRPF, SSB, ITBP, AR) signature to 10–20 KB and photo to 20–50 KB JPG with exact KB accuracy.",
    livePhotoNote:
      "SSC GD applications on ssc.gov.in require live camera photo capture (no cap, no glasses, clear light wall). Prepare your crisp 10–20 KB horizontal signature right below.",
    verificationNote:
      "Cross-check the latest SSC GD Constable notice on ssc.gov.in before submission.",
    documents: [
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "4.0×2.0 cm · 10–20 KB",
        widthPx: 400,
        heightPx: 200,
        physicalLabel: "4.0 × 2.0 cm",
        ratioLabel: "2:1",
        minKb: 10,
        maxKb: 20,
        format: "JPG",
        filename: "ssc_gd_signature_10to20kb.jpg",
        bgHint: "Black or blue ink on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["10–20 KB JPG format", "Clean unruled white paper", "Legible horizontal ink strokes"],
        guidelines: [
          "Sign clearly in black or dark blue ink without clipping edges.",
          "Ensure file size is strictly between 10 KB and 20 KB.",
        ],
      },
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "3.5×4.5 cm · 20–50 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ssc_gd_photo_20to50kb.jpg",
        bgHint: "Plain white or light background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["Clear face without glasses or cap", "Plain light background", "20–50 KB JPG output"],
        guidelines: ["Both ears visible, front-facing, even daylight lighting."],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Signature strictly 10–20 KB JPG, crisp and legible" },
      { ok: true, text: "Plain white/light wall with bright front light" },
      { ok: true, text: "Unruled white paper, running-hand ink signature" },
      { ok: false, text: "Cap, mask, uniform hat, or glasses in photo" },
      { ok: false, text: "Blurry mobile snapshot or ruled notebook page" },
      { ok: false, text: "Signature size under 10 KB or over 20 KB" },
    ],
    errorsAndFixes: [
      { err: "“Signature size invalid (must be 10–20 KB)”", fix: "Select Signature mode, keep Auto-match target KB ON, and pick 15 KB." },
      { err: "“Dark shadows on notebook paper”", fix: "Write on blank white paper and click Clean White Paper & Dark Ink Boost." },
      { err: "“Photo over 50 KB”", fix: "Switch to Photo mode and tap 35 KB Quick Set to compress cleanly." },
      { err: "“HEIC/PNG not supported on portal”", fix: "Export from this tool is always strict .jpg ready for upload." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "SSC GD Constable Upload Pro Tips",
      items: [
        "Signature: 4.0×2.0 cm (400×200 px), strictly 10–20 KB JPG on blank unruled white paper (avoid ruled notebook pages).",
        "Photo Rules: Live photo capture is mandatory on ssc.gov.in; scanned backup specs are 3.5×4.5 cm, 20–50 KB JPG.",
        "Clear Face & Lighting: Remove caps, masks, and spectacles; stand facing a bright light in front of a plain wall.",
        "Clean Scans: Tap Clean White Paper & Dark Ink Boost to fix dim phone-camera shadows.",
      ],
      note: "Always verify active SSC GD Constable instructions on ssc.gov.in.",
    },
    faqs: [
      {
        q: "What is the signature size for SSC GD Constable 2026?",
        a: "SSC GD signature must be 10 KB to 20 KB in JPG format with dimensions 4.0 × 2.0 cm (approx. 400 × 200 px).",
      },
      {
        q: "Is live photo capture mandatory for SSC GD?",
        a: "Yes, ssc.gov.in captures a live photograph via webcam or phone camera during form submission. Remove glasses and caps before capturing.",
      },
      {
        q: "Can I use ruled copy paper for my GD signature?",
        a: "No! Always sign on blank, unruled white paper using black or dark blue pen to avoid rejection.",
      },
      {
        q: "What photo size applies if a scanned copy is needed?",
        a: "Keep it 3.5 × 4.5 cm (350 × 450 px), 20–50 KB, JPG format, with plain light background.",
      },
      {
        q: "Does this tool work offline-safely in Chrome on Android?",
        a: "Yes — all resizing happens inside your browser locally, with zero image uploads to any server.",
      },
      {
        q: "What age limit applies for SSC GD Constable?",
        a: "Check your exact eligibility with category relaxation using our SSC Age Calculator (/toolkit/age-calculator).",
      },
    ],
  }),

  /* ── 5. SSC MTS ─────────────────────────────────────────────────────── */
  withShortcuts({
    id: "ssc-mts",
    href: "/toolkit/resizer/ssc-mts",
    name: "SSC MTS",
    fullTitle: "SSC MTS & Havaldar Photo & Signature Resizer",
    shortCode: "MTS",
    authority: "Staff Selection Commission",
    portalName: "ssc.gov.in",
    portalUrl: "https://ssc.gov.in",
    category: "SSC",
    accentClass: "from-teal-800 via-emerald-600 to-green-600",
    badgeBg: "bg-teal-600",
    seoTitle: "SSC MTS & Havaldar Photo Signature Resizer 2026 (10–20 KB Sig)",
    seoDescription:
      "Resize SSC MTS & Havaldar signature to 10–20 KB (4×2 cm) and passport photo to 20–50 KB (3.5×4.5 cm) JPG on ssc.gov.in guidelines. Free, instant exact KB slider, 100% private.",
    keywords: [
      "SSC MTS Photo Resizer",
      "SSC MTS Signature Size 10 to 20 KB",
      "SSC Havaldar Photo Resize",
      "MTS Signature Converter JPG",
      "ssc.gov.in MTS Photo Rules",
    ],
    heroSummary:
      "Format your SSC MTS & Havaldar signature strictly to 10–20 KB (4×2 cm) and passport photo to 20–50 KB (3.5×4.5 cm) JPG — zero uploads.",
    livePhotoNote:
      "SSC MTS & Havaldar on ssc.gov.in uses live photo capture during registration. Resize your horizontal signature to 10–20 KB JPG right below.",
    verificationNote:
      "Confirm current upload requirements in the official SSC MTS & Havaldar notice on ssc.gov.in.",
    documents: [
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "4.0×2.0 cm · 10–20 KB",
        widthPx: 400,
        heightPx: 200,
        physicalLabel: "4.0 × 2.0 cm",
        ratioLabel: "2:1",
        minKb: 10,
        maxKb: 20,
        format: "JPG",
        filename: "ssc_mts_signature_10to20kb.jpg",
        bgHint: "Black or blue ink on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["10–20 KB JPG", "Unruled white paper", "No block letters"],
        guidelines: ["Sign horizontally in black or blue ballpoint pen with clean white margin."],
      },
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "3.5×4.5 cm · 20–50 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ssc_mts_photo_20to50kb.jpg",
        bgHint: "Plain white or light background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["20–50 KB JPG", "No spectacles or caps", "Centered front face"],
        guidelines: ["Recent passport-size photo against a clean plain light wall."],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Signature strictly 10–20 KB JPG on blank white paper" },
      { ok: true, text: "Full frontal face with plain light background" },
      { ok: true, text: "Horizontal running-hand signature" },
      { ok: false, text: "Eyeglasses, sunglasses, cap, or shadow behind head" },
      { ok: false, text: "Blurred, cropped, or tilted signature scan" },
      { ok: false, text: "Signature smaller than 10 KB or larger than 20 KB" },
    ],
    errorsAndFixes: [
      { err: "“Signature size must be 10–20 KB”", fix: "Select Signature mode, keep Auto-match target KB ON, and set 15 KB." },
      { err: "“Image appears stretched”", fix: "Use 'Fit Inside' mode for signatures so the natural aspect ratio stays crisp." },
      { err: "“Background looks too dark”", fix: "Tap Clean White Paper & Dark Ink Boost for signatures, or use Brightness slider for photos." },
      { err: "“Photo size above 50 KB”", fix: "Tap the 35 KB Quick Set button in Photo mode for clean JPG output." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "SSC MTS & Havaldar Upload Pro Tips",
      items: [
        "Signature: 4.0×2.0 cm (400×200 px), strictly 10–20 KB JPG using black or dark blue ink on plain unruled paper.",
        "Photo Rules: Live webcam/mobile photo capture on ssc.gov.in; scanned backup specs are 3.5×4.5 cm, 20–50 KB JPG.",
        "Plain Wall & No Glasses: Remove all spectacles and caps before capturing your live photograph.",
        "Exact KB Control: Tap the −5 / +5 buttons or Quick Set chip (15 KB) for instant portal-ready compression.",
      ],
      note: "Always check the latest SSC MTS & Havaldar notification on ssc.gov.in.",
    },
    faqs: [
      {
        q: "What is the SSC MTS signature file size limit?",
        a: "Strictly 10 KB to 20 KB in JPG/JPEG format with approx. 4.0 × 2.0 cm (400 × 200 px) dimensions.",
      },
      {
        q: "What is the SSC MTS & Havaldar photo requirement?",
        a: "Live photo capture is done on ssc.gov.in without glasses or caps. Scanned backups should be 3.5 × 4.5 cm, 20–50 KB JPG.",
      },
      {
        q: "Can I fix a dim signature scan from my mobile camera?",
        a: "Yes — click 'Clean White Paper & Dark Ink Boost' to make gray paper pure white and sharpen ink strokes.",
      },
      {
        q: "Is this tool safe for personal photos?",
        a: "Yes! All resizing runs inside your browser with zero server uploads.",
      },
      {
        q: "Can I check my MTS & Havaldar age eligibility?",
        a: "Use our SSC Age Calculator (/toolkit/age-calculator) with 18–25 and 18–27 cadre checks plus category relaxations.",
      },
      {
        q: "Does this support exact 15 KB signature download?",
        a: "Yes! Tap '15 KB' Quick Set (or type 15) and our engine targets 15 KB accurately.",
      },
    ],
  }),

  /* ── 6. RRB NTPC / GROUP D ──────────────────────────────────────────── */
  withShortcuts({
    id: "rrb-ntpc",
    href: "/toolkit/resizer/rrb-ntpc",
    name: "RRB NTPC / Group D",
    fullTitle: "RRB NTPC & Group D Signature & Photo Resizer",
    shortCode: "RRB",
    authority: "Railway Recruitment Board",
    portalName: "rrbapply.gov.in",
    portalUrl: "https://www.rrbapply.gov.in",
    category: "Railways",
    accentClass: "from-slate-900 via-blue-900 to-sky-700",
    badgeBg: "bg-sky-700",
    seoTitle: "RRB NTPC & Group D Signature Resizer 2026 (30–49 KB Black Ink)",
    seoDescription:
      "Resize RRB NTPC, ALP, Technician & Group D signature strictly to 30–49 KB JPG (black ink on white paper) for rrbapply.gov.in. Live photo guidelines, Clean White Ink Boost, 100% private.",
    keywords: [
      "RRB NTPC Signature Resizer 30 to 49 KB",
      "RRB Group D Signature Size",
      "rrbapply.gov.in Signature Upload",
      "RRB Photo Live Capture Guidelines",
      "Railway Form Signature Converter Black Ink",
    ],
    heroSummary:
      "Resize your Railway RRB NTPC / Group D signature strictly to 30–49 KB JPG (black ink on white paper) as required by rrbapply.gov.in.",
    livePhotoNote:
      "rrbapply.gov.in now uses LIVE photo capture directly via webcam/phone camera — keep a plain white/off-white wall and NO glasses/caps. Only your scanned BLACK INK signature (strictly 30–49 KB JPG!) needs to be uploaded.",
    verificationNote:
      "Check your specific CEN notification on rrbapply.gov.in before uploading — RRB strictly rejects signatures under 30 KB or over 49 KB.",
    documents: [
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "350×150 px · 30–49 KB",
        widthPx: 350,
        heightPx: 150,
        physicalLabel: "Min 140×60 px (50×20 mm)",
        ratioLabel: "7:3",
        minKb: 30,
        maxKb: 49,
        format: "JPG",
        filename: "rrb_signature_30to49kb.jpg",
        bgHint: "BLACK ink pen ONLY on plain white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: [
          "BLACK ink pen ONLY (avoid blue ink)",
          "Strictly 30 KB to 49 KB JPG format",
          "Running/cursive hand — NO block capitals",
        ],
        guidelines: [
          "Sign using a BLACK ink pen on clean, unruled white paper.",
          "File size must stay STRICTLY between 30 KB and 49 KB (50 KB+ gets rejected on rrbapply.gov.in!).",
          "Minimum 140 × 60 px at 100+ DPI — our 350 × 150 px export keeps strokes razor sharp.",
          "Do NOT sign in ALL CAPITAL (block) letters or upload a digital font signature.",
        ],
      },
      {
        id: "photo",
        label: "Passport Photograph (Backup)",
        shortLabel: "320×400 px · 30–70 KB",
        widthPx: 320,
        heightPx: 400,
        ratioLabel: "4:5",
        minKb: 30,
        maxKb: 70,
        format: "JPG",
        filename: "rrb_photo_30to70kb.jpg",
        bgHint: "Plain white background (live capture on portal)",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: [
          "Plain white background only",
          "30–70 KB JPG (backup / older CEN notices)",
          "No sunglasses, caps, or shadows",
        ],
        guidelines: [
          "Modern CEN applications on rrbapply.gov.in capture live photo via camera.",
          "Use this preset only when a specific Railway notification requests a scanned passport photo.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "BLACK ink signature on clean unruled white paper" },
      { ok: true, text: "File size strictly 30–49 KB JPG (never 50 KB+)" },
      { ok: true, text: "Running handwriting matching exam-hall signature" },
      { ok: false, text: "ALL CAPITAL / block letter signature (instant rejection!)" },
      { ok: false, text: "Blue ink, gel smudging, or ruled paper lines" },
      { ok: false, text: "Signature under 30 KB or over 49 KB" },
    ],
    errorsAndFixes: [
      { err: "“Signature file size must be between 30 KB and 49 KB”", fix: "Select Signature mode, keep Auto-match target KB ON, and pick 40 KB (safely inside 30–49 KB!)." },
      { err: "“My black ink signature is only 14 KB!”", fix: "Clean white paper compresses very small — our Auto-match target KB safely bumps it to 40.0 KB with 100% sharp ink." },
      { err: "“Signature rejected for capital letters / blue ink”", fix: "Re-sign naturally in running hand with a black ballpoint pen and convert to Black & White in Fine-Tune if needed." },
      { err: "“Live photo rejected on rrbapply.gov.in”", fix: "Stand against a plain white/off-white wall with bright frontal light, remove spectacles/caps, and keep phone steady." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "RRB NTPC & Group D (30–49 KB) Pro Tips",
      items: [
        "Strict Black Ink Rule: Sign using a BLACK ink pen ONLY on plain unruled white paper (avoid blue ink).",
        "Exact 30–49 KB Limit: Files under 30 KB or at/above 50 KB fail validation on rrbapply.gov.in — pick 40 KB for safest clearance.",
        "No Block Capitals: Sign naturally in your regular running handwriting matching your exam-hall signature.",
        "Live Photo Capture: rrbapply.gov.in captures your photo live — sit against a plain white/off-white wall without glasses or cap.",
      ],
      note: "Always confirm your active CEN notification details on rrbapply.gov.in before submission.",
    },
    faqs: [
      {
        q: "What is the exact RRB NTPC & Group D signature size in KB?",
        a: "On rrbapply.gov.in, the signature file must be strictly between 30 KB and 49 KB in JPG/JPEG format (minimum 140 × 60 pixels).",
      },
      {
        q: "Is black ink mandatory for RRB signatures?",
        a: "Yes — sign with a black ink pen on plain white unruled paper. Blue ink or faint pencil scans risk rejection during scrutiny.",
      },
      {
        q: "Why did my RRB signature get rejected when it was 50 KB?",
        a: "RRB enforces a strict 49 KB upper limit (not 50 KB!). Set our slider to 40 KB for a safe buffer inside 30–49 KB.",
      },
      {
        q: "Do I need to upload a passport photo for RRB NTPC / Group D?",
        a: "No, rrbapply.gov.in now uses live camera photo capture directly inside the portal. Our Photo preset is included only for older/special Railway notices.",
      },
      {
        q: "Can I sign in ALL CAPITAL letters for RRB?",
        a: "No! RRB notifications explicitly warn that signatures in block/capital letters are rejected.",
      },
      {
        q: "How do I turn a 12 KB crisp black signature into 40 KB?",
        a: "Keep 'Auto-match target KB' enabled and tap 40 KB — harmless JFIF comment metadata safely raises the file size without blurring your signature.",
      },
    ],
  }),

  /* ── 7. UPSC CSE / NDA / CDS ────────────────────────────────────────── */
  withShortcuts({
    id: "upsc",
    href: "/toolkit/resizer/upsc",
    name: "UPSC CSE / NDA / CDS",
    fullTitle: "UPSC Photo & Triple-Signature Resizer",
    shortCode: "UPSC",
    authority: "Union Public Service Commission",
    portalName: "upsconline.nic.in",
    portalUrl: "https://upsconline.nic.in",
    category: "UPSC",
    accentClass: "from-slate-900 via-indigo-950 to-blue-800",
    badgeBg: "bg-slate-800",
    seoTitle: "UPSC Photo & Triple-Signature Resizer 2026 (20–200 KB & Name/Date)",
    seoDescription:
      "Resize UPSC CSE, NDA, CDS, CAPF photo (350–1000 px, 20–200 KB with Name & Date strip) and triple signature (20–100 KB, black ink) for upsconline.nic.in — 100% browser private.",
    keywords: [
      "UPSC Photo Resizer 20 to 200 KB",
      "UPSC Name and Date Photo Generator",
      "UPSC Triple Signature Resizer 20 to 100 KB",
      "upsconline.nic.in Photo Resize",
      "UPSC CSE NDA CDS Photo Guidelines 2026",
    ],
    heroSummary:
      "Prepare UPSC CSE/NDA/CDS/CAPF passport photo (400×400 px, 20–200 KB, optional Name & Date strip) and triple-signature file (400×400 px, 20–100 KB) JPG.",
    livePhotoNote:
      "UPSC CAF (upsconline.nic.in) also includes a Live Photograph step via webcam/QR code AND requires a recent photo (not older than 10 days), white background, and the Triple-Signature scan (3 black-ink signatures stacked vertically!).",
    verificationNote:
      "Always verify whether your specific UPSC notice requires Name & Date printed on the photo strip and 3 vertical black-ink signatures on upsconline.nic.in.",
    documents: [
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "400×400 px · 20–200 KB",
        widthPx: 400,
        heightPx: 400,
        physicalLabel: "350–1000 px square",
        ratioLabel: "1:1",
        minKb: 20,
        maxKb: 200,
        format: "JPG",
        filename: "photo.jpg",
        bgHint: "Plain white background · 3/4th face coverage",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: [
          "Square 1:1 ratio (min 350×350, max 1000×1000 px)",
          "Recent photo (not older than 10 days)",
          "20–200 KB JPG · Name & Date strip supported",
        ],
        guidelines: [
          "Use a plain white background with 3/4th (75%) of the area covered by your face.",
          "File must be named photo.jpg (this tool downloads it named photo.jpg automatically!) between 20 KB and 200 KB.",
          "Check your UPSC cycle notice for Name & Date of Photo (use our Add Name & Date tab!).",
          "Appearance must match your Live Photo capture and exam-day appearance.",
        ],
      },
      {
        id: "signature",
        label: "Triple Signature (3× Black Ink)",
        shortLabel: "400×400 px · 20–100 KB",
        widthPx: 400,
        heightPx: 400,
        physicalLabel: "350–500 px",
        ratioLabel: "1:1",
        minKb: 20,
        maxKb: 100,
        format: "JPG",
        filename: "signature.jpg",
        bgHint: "Sign 3 times vertically in BLACK ink on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: [
          "Sign 3 times vertically (one below another)",
          "BLACK ink ONLY on plain white unlined paper",
          "20–100 KB JPG · auto-named signature.jpg",
        ],
        guidelines: [
          "UPSC Triple-Signature rule: on blank white paper, sign 3 times one below the other using BLACK ink only.",
          "Scan/photograph all three signatures together inside ONE single square JPG file (20–100 KB).",
          "Use Clean White Paper & Dark Ink Boost if mobile camera lighting makes paper gray.",
          "File is automatically downloaded as signature.jpg as expected by upsconline.nic.in.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Recent white-background photo (within 10 days) · 75% face" },
      { ok: true, text: "3 vertical BLACK ink signatures in one file (signature.jpg)" },
      { ok: true, text: "Clear Name & Date strip if required by active UPSC notice" },
      { ok: false, text: "Single signature instead of 3 vertical signatures" },
      { ok: false, text: "Blue ink or ruled notebook paper for signature" },
      { ok: false, text: "Old photo (>10 days), dark background, or blurred text" },
    ],
    errorsAndFixes: [
      { err: "“Signature rejected for not having 3 signatures”", fix: "Sign your name 3 times vertically on plain white paper with black ink and upload all three together as one image." },
      { err: "“Photo size outside 20–200 KB”", fix: "Pick 80 KB or 120 KB using the slider/Quick Set chips — exported as photo.jpg." },
      { err: "“Signature size outside 20–100 KB”", fix: "Select Signature mode with Auto-match target KB ON and pick 50 KB — exported as signature.jpg." },
      { err: "“Need Name & Date at bottom of photo”", fix: "Open the 'Add Name & Date' tab, type your full name in block letters, pick the photo date (≤10 days old), and download." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "UPSC Photo & Triple-Signature Pro Tips",
      items: [
        "Passport Photo (photo.jpg): 400×400 px (350–1000 px range), 20–200 KB JPG, plain white background, not older than 10 days.",
        "Name & Date Strip: Open the Add Name & Date tab to add your name and photo date cleanly at the bottom when required.",
        "Triple Signature (signature.jpg): Sign 3 times vertically (one below another) in BLACK ink on blank white paper — upload all three as ONE image (20–100 KB).",
        "Live Photo Match: upsconline.nic.in also runs a live webcam/QR photo step that cross-checks against your uploaded photo.",
      ],
      note: "Downloads save automatically as exact photo.jpg and signature.jpg filenames expected by upsconline.nic.in.",
    },
    faqs: [
      {
        q: "What is the UPSC Triple-Signature rule?",
        a: "On upsconline.nic.in, candidates must sign three times vertically (one below another) using black ink on plain white paper and upload all three together as a single JPG file (signature.jpg, 20–100 KB).",
      },
      {
        q: "What are the exact UPSC photo dimensions and KB size?",
        a: "Between 350 × 350 px (min) and 1000 × 1000 px (max), 20 KB to 200 KB, JPG format, named photo.jpg, with a plain white background and ~75% face coverage.",
      },
      {
        q: "Is Name & Date mandatory on UPSC photos?",
        a: "UPSC has asked for candidate name and date of photo (not older than 10 days from application start) in recent cycles. Use our Add Name & Date tab to print it cleanly — and check your current notice on upsconline.nic.in.",
      },
      {
        q: "Can I use blue ink for UPSC signature?",
        a: "No — use black ink only on plain unruled white paper.",
      },
      {
        q: "Are my UPSC photo & signature uploaded to SSCZone?",
        a: "Never. Everything executes 100% locally in your browser with zero server storage.",
      },
      {
        q: "Does this cover CSE, NDA, CDS, CAPF, and EPFO?",
        a: "Yes, all of them run through the Common Application Form (CAF) on upsconline.nic.in.",
      },
    ],
  }),

  /* ── 8. IBPS / SBI BANK (4 REAL DOCS!) ──────────────────────────────── */
  withShortcuts({
    id: "ibps-bank",
    href: "/toolkit/resizer/ibps-bank",
    name: "IBPS / SBI Bank",
    fullTitle: "IBPS & SBI Photo, Signature, Thumb & Declaration Resizer",
    shortCode: "BANK",
    authority: "IBPS & State Bank of India",
    portalName: "ibps.in / sbi.co.in",
    portalUrl: "https://www.ibps.in",
    category: "Banking",
    accentClass: "from-purple-800 via-violet-600 to-indigo-700",
    badgeBg: "bg-purple-700",
    seoTitle: "IBPS & SBI Photo, Signature, Thumb & Declaration Resizer 2026",
    seoDescription:
      "All-in-one IBPS PO/Clerk/RRB & SBI resizer: Photo (200×230 px, 20–50 KB), Signature (140×60 px, 10–20 KB), Left Thumb (240×240 px, 20–50 KB), and Handwritten Declaration (800×400 px, 50–100 KB) JPG.",
    keywords: [
      "IBPS Photo Resizer 200x230",
      "IBPS Signature 140x60 10 to 20 KB",
      "IBPS Left Thumb Impression Resizer 240x240",
      "IBPS Handwritten Declaration Resizer 800x400 50 to 100 KB",
      "SBI PO Clerk Document Resizer",
    ],
    heroSummary:
      "All 4 IBPS & SBI uploads in one studio: Photo (200×230 px), Signature (140×60 px), Left Thumb Impression (240×240 px), and Handwritten Declaration (800×400 px) JPG.",
    livePhotoNote:
      "IBPS/SBI portals also offer live webcam/phone photo capture alongside scanned upload. Remember: Signature & Declaration MUST be in BLACK ink and NOT in capital letters!",
    verificationNote:
      "Always verify exact Handwritten Declaration wording in your active IBPS/SBI notification PDF (SBI notices occasionally require DOB or extra lines).",
    documents: [
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "200×230 px · 20–50 KB",
        widthPx: 200,
        heightPx: 230,
        physicalLabel: "4.5 × 3.5 cm",
        ratioLabel: "20:23",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ibps_photo_200x230.jpg",
        bgHint: "Plain light / white background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["200 × 230 px portrait", "20–50 KB JPG", "No red-eye, flash, or dark glasses"],
        guidelines: ["Preferred dimensions are 200 × 230 pixels against a plain light/white wall."],
      },
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "140×60 px · 10–20 KB",
        widthPx: 140,
        heightPx: 60,
        ratioLabel: "7:3",
        minKb: 10,
        maxKb: 20,
        format: "JPG",
        filename: "ibps_signature_140x60.jpg",
        bgHint: "BLACK ink ONLY on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["140 × 60 px landscape", "10–20 KB JPG", "BLACK ink · NO capital letters"],
        guidelines: [
          "Must be signed using a BLACK ink pen on white paper.",
          "Signatures in ALL CAPITAL letters are strictly NOT accepted by IBPS & SBI.",
        ],
      },
      {
        id: "thumb",
        label: "Left Thumb Impression",
        shortLabel: "240×240 px · 20–50 KB",
        widthPx: 240,
        heightPx: 240,
        physicalLabel: "3.0 × 3.0 cm (200 DPI)",
        ratioLabel: "1:1",
        minKb: 20,
        maxKb: 50,
        format: "JPG",
        filename: "ibps_left_thumb_240x240.jpg",
        bgHint: "Blue or black ink pad on white paper",
        defaultFitMode: "contain",
        guideType: "thumb",
        supportsInkBoost: true,
        checklist: ["240 × 240 px square", "20–50 KB JPG", "Clear unsmudged thumb ridges"],
        guidelines: [
          "Press left thumb neatly using a black or blue ink stamp pad on blank white paper.",
          "Avoid excess ink that turns the impression into a solid smudge (ridges must show).",
          "If a candidate does not have a left thumb, the right thumb may be used.",
        ],
      },
      {
        id: "declaration",
        label: "Handwritten Declaration",
        shortLabel: "800×400 px · 50–100 KB",
        widthPx: 800,
        heightPx: 400,
        physicalLabel: "10 × 5 cm (200 DPI)",
        ratioLabel: "2:1",
        minKb: 50,
        maxKb: 100,
        format: "JPG",
        filename: "ibps_declaration_800x400.jpg",
        bgHint: "English only · BLACK ink · NO capitals",
        defaultFitMode: "contain",
        guideType: "doc",
        supportsInkBoost: true,
        checklist: ["800 × 400 px (50–100 KB JPG)", "Written in English by hand ONLY", "NO ALL CAPITAL letters"],
        guidelines: [
          "Write the exact declaration in your own handwriting in ENGLISH using a BLACK ink pen on white paper.",
          "Do NOT type it, have someone else write it, or write in ALL CAPITAL letters.",
          "Keep all 4 edges clear and tap Clean White Paper Boost to brighten mobile snaps.",
        ],
        copyText: {
          title: "Standard IBPS Handwritten Declaration Text",
          body: "I, [Your Full Name], hereby declare that all the information submitted by me in the application form is correct, true and valid. I will present the supporting documents as and when required.",
          note: "Check your exact notification PDF — SBI forms sometimes require adding Date of Birth or extra sentences.",
        },
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Black ink for Signature & Handwritten Declaration" },
      { ok: true, text: "Clear thumb ridge lines (not smudged blotch)" },
      { ok: true, text: "Declaration written in English running hand (50–100 KB)" },
      { ok: false, text: "CAPITAL/BLOCK letters in Signature or Declaration" },
      { ok: false, text: "Declaration written in Hindi or typed on computer" },
      { ok: false, text: "Wrong file KB limit (e.g. Signature over 20 KB)" },
    ],
    errorsAndFixes: [
      { err: "“Handwritten declaration file size must be 50–100 KB”", fix: "Select the Declaration tab (800×400 px), keep Auto-match target KB ON, and pick 75 KB." },
      { err: "“Left thumb impression under 20 KB”", fix: "Select the Thumb tab (240×240 px) and set target to 32 KB — crisp ridges stay untouched." },
      { err: "“Signature blurry at 140×60 px”", fix: "Use 'Fit Inside' + Clean White Paper & Dark Ink Boost and keep Target Size at 15 KB." },
      { err: "“Declaration text looks gray/unreadable”", fix: "Tap Clean White Paper & Dark Ink Boost and slightly raise Contrast inside Fine-Tune." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "IBPS & SBI All-4 Documents Pro Tips",
      items: [
        "Photograph: 200×230 px (4.5×3.5 cm), 20–50 KB JPG against a plain light or white background.",
        "Signature: 140×60 px, 10–20 KB JPG — BLACK ink ONLY on white paper, never in ALL CAPITAL letters.",
        "Left Thumb Impression: 240×240 px (3×3 cm), 20–50 KB JPG — clean blue or black stamp pad print with visible ridges.",
        "Handwritten Declaration: 800×400 px (10×5 cm), 50–100 KB JPG — written by hand in ENGLISH only, BLACK ink, no block capitals.",
      ],
      note: "Open the Handwritten Declaration tab above to copy the standard IBPS declaration text in one click.",
    },
    faqs: [
      {
        q: "What are the exact IBPS/SBI sizes for Photo, Signature, Thumb & Declaration?",
        a: "Photo: 200×230 px (20–50 KB). Signature: 140×60 px (10–20 KB, black ink). Left Thumb Impression: 240×240 px (20–50 KB). Handwritten Declaration: 800×400 px (50–100 KB, English, black ink).",
      },
      {
        q: "What should I write in the IBPS Handwritten Declaration?",
        a: "I, [Your Name], hereby declare that all the information submitted by me in the application form is correct, true and valid. I will present the supporting documents as and when required. Always check SBI/IBPS notice PDF for any extra line.",
      },
      {
        q: "Can I write the IBPS declaration in Hindi or ALL CAPITAL letters?",
        a: "No! It must be handwritten in English only, in normal running handwriting (not block capitals), with black ink.",
      },
      {
        q: "Which thumb should I use if my left thumb is missing/injured?",
        a: "Per IBPS guidelines, candidates without a left thumb may upload the right thumb impression.",
      },
      {
        q: "Can I prepare all 4 IBPS documents privately here?",
        a: "Yes — switch between all 4 document tabs above; every file stays 100% locally in your browser with zero uploads.",
      },
      {
        q: "Does this work for IBPS PO, Clerk, SO, RRB PO/Clerk, and SBI PO/Clerk?",
        a: "Yes — all IBPS and SBI exams share these core upload specs (always verify active notification text for declaration wording).",
      },
    ],
  }),

  /* ── 9. NEET UG (4 REAL DOCS!) ──────────────────────────────────────── */
  withShortcuts({
    id: "neet-ug",
    href: "/toolkit/resizer/neet-ug",
    name: "NEET UG",
    fullTitle: "NEET UG Photo, Postcard, Signature & Thumb Resizer",
    shortCode: "NEET",
    authority: "National Testing Agency (NTA)",
    portalName: "neet.nta.nic.in",
    portalUrl: "https://neet.nta.nic.in",
    category: "Medical",
    accentClass: "from-amber-600 via-orange-600 to-rose-600",
    badgeBg: "bg-orange-600",
    seoTitle: "NEET UG Photo, Postcard (4×6), Signature & Finger Impression Resizer 2026",
    seoDescription:
      "Complete NTA NEET UG resizer: Passport photo (10–200 KB), Postcard 4×6\" photo (10–200 KB), Signature (10–100 KB), and Left/Right finger impressions (10–200 KB) JPG with Name & Date strip.",
    keywords: [
      "NEET UG Photo Resizer 10 to 200 KB",
      "NEET Postcard Size Photo 4x6 Resizer",
      "NEET UG Signature Size 10 to 100 KB",
      "NEET Left Right Hand Fingers Thumb Impression",
      "NEET Photo Name and Date Generator",
    ],
    heroSummary:
      "All 4 NTA NEET UG uploads in one place: Passport Photo (10–200 KB), Postcard 4\"×6\" (10–200 KB), Signature (10–100 KB), and Finger/Thumb Impressions (10–200 KB) JPG.",
    verificationNote:
      "Always verify the active NTA NEET UG Information Bulletin at neet.nta.nic.in for Name & Date strip requirements.",
    documents: [
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "350×450 px · 10–200 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 10,
        maxKb: 200,
        format: "JPG",
        filename: "neet_passport_photo.jpg",
        bgHint: "Plain white background · 80% face with ears",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["80% face visible including both ears", "Plain white background, no mask", "10–200 KB JPG (Name & Date supported)"],
        guidelines: [
          "Recent photo (color or B&W) with 80% face coverage including ears against a white background.",
          "Switch to Add Name & Date tab if your NTA bulletin requests name & photo date below the face.",
        ],
      },
      {
        id: "postcard",
        label: "Postcard Photo (4×6\")",
        shortLabel: "1200×1800 px · 10–200 KB",
        widthPx: 1200,
        heightPx: 1800,
        physicalLabel: "4 × 6 inches",
        ratioLabel: "2:3",
        minKb: 10,
        maxKb: 200,
        format: "JPG",
        filename: "neet_postcard_4x6.jpg",
        bgHint: "4×6 inch vertical · white background",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["Exact 4:6 inch (2:3) portrait ratio", "White background, 80% face visible", "10–200 KB JPG"],
        guidelines: [
          "Keep the exact same photo as your passport upload, cropped vertically to 4×6 inches (2:3).",
          "Target ~80–150 KB so the postcard stays sharp during printing on exam day.",
        ],
      },
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "300×120 px · 10–100 KB",
        widthPx: 300,
        heightPx: 120,
        ratioLabel: "5:2",
        minKb: 10,
        maxKb: 100,
        format: "JPG",
        filename: "neet_signature.jpg",
        bgHint: "Black ink on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["10–100 KB JPG format", "Clear black ink signature", "Running hand (no ALL CAPS)"],
        guidelines: ["Sign in black ink on unruled white paper; avoid capital-letter signatures."],
      },
      {
        id: "thumb",
        label: "Finger & Thumb Impressions",
        shortLabel: "600×350 px · 10–200 KB",
        widthPx: 600,
        heightPx: 350,
        ratioLabel: "12:7",
        minKb: 10,
        maxKb: 200,
        format: "JPG",
        filename: "neet_fingers_thumb_impression.jpg",
        bgHint: "Left & Right hand fingers on white sheet",
        defaultFitMode: "contain",
        guideType: "thumb",
        supportsInkBoost: true,
        checklist: ["Both left & right hand fingers + thumbs", "Blue/black stamp ink on white paper", "10–200 KB JPG"],
        guidelines: [
          "Take clear impressions of left and right hand fingers and thumbs on a single plain white sheet.",
          "Tap Clean White Paper & Dark Ink Boost if mobile shadows obscure ridge details.",
        ],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "80% face coverage including both ears on white background" },
      { ok: true, text: "Same photo used for both Passport & 4×6\" Postcard" },
      { ok: true, text: "Clear black-ink signature & unsmudged finger impressions" },
      { ok: false, text: "Mask, cap, goggles, or dark background" },
      { ok: false, text: "Low-resolution blurred Postcard photo" },
      { ok: false, text: "Signature in ALL CAPITAL letters" },
    ],
    errorsAndFixes: [
      { err: "“Postcard photo exceeds 200 KB”", fix: "Select Postcard (4×6\") tab and slide Target Size to 120 KB for crisp printing inside 200 KB." },
      { err: "“Signature or thumb file size invalid”", fix: "Use 10–100 KB for Signature and 10–200 KB for Finger/Thumb impressions." },
      { err: "“Need Name & Date strip on NEET photo”", fix: "Click the 'Add Name & Date' tab and type your full name + photo date." },
      { err: "“Shadows on finger impression sheet”", fix: "Tap Clean White Paper & Dark Ink Boost to clean the background instantly." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "NEET UG All-4 Uploads Pro Tips",
      items: [
        "Passport Photo: 10–200 KB JPG, plain white background, 80% face coverage including both ears.",
        "Postcard Photo (4×6 in): 1200×1800 px (2:3 ratio), 10–200 KB JPG — use the exact same photo as your passport upload.",
        "Signature: 300×120 px, 10–100 KB JPG — natural running-hand signature in black ink on blank white paper.",
        "Left & Right Finger/Thumb Impressions: 600×350 px, 10–200 KB JPG — clear blue or black stamp ink on one white sheet.",
      ],
      note: "Use the Add Name & Date tab when requested and verify active rules in the neet.nta.nic.in Information Bulletin.",
    },
    faqs: [
      {
        q: "What is the NEET UG postcard photo size and KB limit?",
        a: "4.0 × 6.0 inches (2:3 portrait ratio, exported crisp at 1200 × 1800 px), JPG format, between 10 KB and 200 KB.",
      },
      {
        q: "What is the NEET UG signature size limit?",
        a: "Between 10 KB and 100 KB in JPG format, signed naturally in black ink on plain white paper.",
      },
      {
        q: "Are both left and right hand impressions required for NEET UG?",
        a: "Yes — NTA requires clear left and right hand fingers and thumb impressions combined in a single JPG file (10–200 KB).",
      },
      {
        q: "Can I add Name & Date on both Passport and Postcard photos?",
        a: "Yes! Both photo tabs support the Add Name & Date bottom strip.",
      },
      {
        q: "Why should I aim for 120 KB on the 4×6\" postcard instead of 20 KB?",
        a: "Higher KB preserves facial sharpness when printed onto the Admit Card at 4×6 inches, while staying safely below NTA's 200 KB ceiling.",
      },
      {
        q: "Are images uploaded to SSCZone?",
        a: "No — everything processes privately inside your browser.",
      },
    ],
  }),

  /* ── 10. JEE MAIN ───────────────────────────────────────────────────── */
  withShortcuts({
    id: "jee-main",
    href: "/toolkit/resizer/jee-main",
    name: "JEE Main",
    fullTitle: "JEE Main Photo & Signature Resizer",
    shortCode: "JEE",
    authority: "National Testing Agency (NTA)",
    portalName: "jeemain.nta.nic.in",
    portalUrl: "https://jeemain.nta.nic.in",
    category: "Engineering",
    accentClass: "from-cyan-700 via-sky-700 to-indigo-800",
    badgeBg: "bg-cyan-700",
    seoTitle: "JEE Main Photo & Signature Resizer 2026 (10–200 KB & 10–100 KB)",
    seoDescription:
      "Resize NTA JEE Main passport photo (10–200 KB, white background) and signature (10–100 KB) JPG cleanly with exact KB control, Add Name & Date, and 100% browser privacy.",
    keywords: [
      "JEE Main Photo Resizer 10 to 200 KB",
      "JEE Main Signature Size 10 to 100 KB",
      "NTA JEE Photo Resize Online",
      "jeemain.nta.nic.in Photo Guidelines",
    ],
    heroSummary:
      "Prepare NTA JEE Main passport photo (10–200 KB, 80% face) and signature (10–100 KB) JPG fast — no Postcard photo required for JEE Main.",
    livePhotoNote:
      "NTA JEE Main portals also include a live photo capture option during online registration — keep plain light background and no spectacles/mask.",
    verificationNote:
      "Cross-check active session guidelines inside the official JEE Main Information Bulletin at jeemain.nta.nic.in.",
    documents: [
      {
        id: "photo",
        label: "Passport Photograph",
        shortLabel: "350×450 px · 10–200 KB",
        widthPx: 350,
        heightPx: 450,
        physicalLabel: "3.5 × 4.5 cm",
        ratioLabel: "7:9",
        minKb: 10,
        maxKb: 200,
        format: "JPG",
        filename: "jee_main_photo.jpg",
        bgHint: "White background · 80% face with ears",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["10–200 KB JPG", "White background, 80% face", "No mask, cap, or dark glasses"],
        guidelines: ["Color or black/white recent photo showing full face including ears against a white background."],
      },
      {
        id: "signature",
        label: "Candidate Signature",
        shortLabel: "300×120 px · 10–100 KB",
        widthPx: 300,
        heightPx: 120,
        ratioLabel: "5:2",
        minKb: 10,
        maxKb: 100,
        format: "JPG",
        filename: "jee_main_signature.jpg",
        bgHint: "Black ink on white paper",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["10–100 KB JPG", "Horizontal clean signature", "No ALL CAPITAL letters"],
        guidelines: ["Sign horizontally on blank white paper using black ink pen."],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "White background, 80% face visible including both ears" },
      { ok: true, text: "Photo 10–200 KB JPG & Signature 10–100 KB JPG" },
      { ok: true, text: "Natural running-hand signature on blank paper" },
      { ok: false, text: "Mask, cap, tinted glasses, or blurred selfie" },
      { ok: false, text: "Uploading PNG/HEIC instead of JPG" },
      { ok: false, text: "Dark shadows over face or signature paper" },
    ],
    errorsAndFixes: [
      { err: "“Photo exceeds 200 KB”", fix: "Target 85–120 KB using the slider — crisp JPG stays well under 200 KB." },
      { err: "“Signature size invalid”", fix: "Select Signature tab (10–100 KB) and target 30–50 KB with Clean White Ink Boost." },
      { err: "“Face not properly centered”", fix: "Drag inside the live preview frame until your face fills the dashed oval." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "JEE Main Upload Pro Tips",
      items: [
        "Passport Photo: 350×450 px, 10–200 KB JPG, plain white background with 80% face coverage including both ears.",
        "Signature: 300×120 px, 10–100 KB JPG, horizontal black-ink signature on blank white paper.",
        "No Postcard Required: Unlike NEET UG, JEE Main does not require a 4×6 inch postcard-size photograph.",
      ],
      note: "Always cross-check session-specific rules in the official jeemain.nta.nic.in Information Bulletin.",
    },
    faqs: [
      {
        q: "What is the JEE Main photo size in KB?",
        a: "10 KB to 200 KB in JPG/JPEG format with 80% face coverage (including ears) on a plain white background.",
      },
      {
        q: "What is the JEE Main signature size in KB?",
        a: "10 KB to 100 KB in JPG/JPEG format, signed horizontally on white paper.",
      },
      {
        q: "Is a 4×6 postcard photo needed for JEE Main?",
        a: "No! Postcard 4×6\" photos are only for NEET UG, not JEE Main.",
      },
      {
        q: "Is my photo stored on SSCZone servers?",
        a: "Never — 100% client-side browser processing.",
      },
    ],
  }),

  /* ── 11. CUSTOM SIZE ────────────────────────────────────────────────── */
  withShortcuts({
    id: "custom",
    href: "/toolkit/resizer/custom",
    name: "Custom Size",
    fullTitle: "Custom Exam Photo & Signature Resizer",
    shortCode: "ANY",
    authority: "Any State, Police, Judiciary or University Portal",
    portalName: "Any Official Portal",
    portalUrl: "/toolkit/resizer",
    category: "Custom",
    accentClass: "from-slate-900 via-slate-700 to-indigo-800",
    badgeBg: "bg-slate-700",
    seoTitle: "Custom Photo & Signature Resizer (Exact Pixels & KB) Online",
    seoDescription:
      "Resize any exam photo or signature to exact custom width × height pixels and target KB range (JPG). Ideal for State PSC, Police, Judiciary, Teaching, and University forms — 100% private.",
    keywords: [
      "Custom Photo Resizer KB and Pixels",
      "Resize Image to Exact KB Online",
      "State PSC Police Exam Photo Resizer",
      "Online Signature Resizer Custom Size",
    ],
    heroSummary:
      "Enter any exact pixel width, height, minimum KB, and maximum KB required by your State PSC, Police, Judiciary, Teaching, or University form.",
    verificationNote:
      "Enter the exact pixel dimensions and KB range from your target exam's official notification before downloading.",
    documents: [
      {
        id: "photo",
        label: "Custom Photograph",
        shortLabel: "Set any px & KB",
        widthPx: 320,
        heightPx: 400,
        ratioLabel: "Custom",
        minKb: 20,
        maxKb: 100,
        format: "JPG",
        filename: "custom_photo_resized.jpg",
        bgHint: "Set custom width, height & KB on the left",
        defaultFitMode: "cover",
        guideType: "face",
        supportsNameDate: true,
        checklist: ["Set exact width & height px from notice", "Pick min–max KB target range", "Verify final preview before upload"],
        guidelines: ["Use custom width/height & KB inputs inside Configuration on the left panel."],
      },
      {
        id: "signature",
        label: "Custom Signature",
        shortLabel: "Set any px & KB",
        widthPx: 300,
        heightPx: 120,
        ratioLabel: "Custom",
        minKb: 10,
        maxKb: 50,
        format: "JPG",
        filename: "custom_signature_resized.jpg",
        bgHint: "Set custom width, height & KB on the left",
        defaultFitMode: "contain",
        guideType: "box",
        supportsInkBoost: true,
        checklist: ["Set exact width & height px", "Clean white paper boost available", "Verify legibility before upload"],
        guidelines: ["Use custom width/height & KB inputs inside Configuration on the left panel."],
      },
    ],
    rejectionChecklist: [
      { ok: true, text: "Match exact pixel width × height from notification" },
      { ok: true, text: "Keep output strictly inside min–max KB range" },
      { ok: true, text: "Always preview exported JPG before portal upload" },
      { ok: false, text: "Stretching portrait photos into landscape frames" },
      { ok: false, text: "Uploading PNG or WebP when portal asks for JPG" },
    ],
    errorsAndFixes: [
      { err: "“Portal rejects width/height mismatch”", fix: "Double-check cm-to-px or exact px listed in your form notice and enter them under Custom Dimensions." },
      { err: "“File too small (below min KB)”", fix: "Keep Auto-match target KB ON and pick a safe midpoint between your min and max KB." },
      { err: "“File too large (above max KB)”", fix: "Drag Target File Size downward (or use −5 / exact number box) until the badge turns green." },
    ],
    quickGuide: {
      badge: "Quick Summary",
      heading: "Custom Resize Pro Tips",
      items: [
        "Enter the exact Width (px), Height (px), Min KB, and Max KB from your exam notification inside Configuration.",
        "Drag and zoom to frame cleanly, then use the slider, −5 / +5 buttons, or exact KB input to hit your target size.",
        "Works for State PSC, Police, TET, Judiciary, Defence, University, and Government job portals — 100% free and private.",
      ],
      note: "Always double-check pixel dimensions and file size rules in your official recruitment notification before upload.",
    },
    faqs: [
      {
        q: "Can I resize to exact KB like 25 KB, 40 KB, or 75 KB?",
        a: "Yes! Enter your Min/Max KB range, then slide or type the exact KB target — our binary-search encoder hits it cleanly.",
      },
      {
        q: "What if my form gives dimensions in cm instead of pixels?",
        a: "At standard 100 DPI, 1 cm ≈ 39–40 px (e.g. 3.5 × 4.5 cm ≈ 350 × 450 px, 4 × 2 cm ≈ 400 × 200 px). Use 200 DPI if your notice specifies higher resolution.",
      },
      {
        q: "Is there any daily limit or watermark?",
        a: "Zero limits and zero watermarks — free forever inside your browser.",
      },
    ],
  }),
];

export const GDS_RESIZER_FAQS: ResizerFaqItem[] =
  EXAM_RESIZER_PRESETS[0].faqs;

export function getPresetById(id: string): ExamResizerPreset | undefined {
  return EXAM_RESIZER_PRESETS.find((p) => p.id === id);
}

export function getPresetHref(id: string): string {
  return getPresetById(id)?.href || `/toolkit/resizer/${id}`;
}
