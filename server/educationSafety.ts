import { parseSafeExternalUrl } from "./validation.ts";

export type ScamRiskLevel = "none" | "low" | "moderate" | "high";

export interface EducationContextSummary {
  academicSession?: string;
  officialPortalUrl?: string;
  scamRiskLevel: ScamRiskLevel;
  redFlags: string[];
  studentSafetyAdvice?: string;
}

const SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "cutt.ly",
  "rb.gy",
  "tiny.cc",
  "shorturl.at",
]);

const FREE_HOSTING_SUFFIXES = [
  ".blogspot.com",
  ".blogspot.com.ng",
  ".wordpress.com",
  ".wixsite.com",
  ".weebly.com",
  ".sites.google.com",
  ".notion.site",
  ".carrd.co",
  ".linktr.ee",
  ".000webhostapp.com",
];

const OFFICIAL_EDU_HOST_PATTERNS = [
  /\.edu$/i,
  /\.edu\.[a-z]{2,3}$/i,
  /\.ac\.[a-z]{2,3}$/i,
  /\.gov$/i,
  /\.gov\.[a-z]{2,3}$/i,
  /(^|\.)unesco\.org$/i,
  /(^|\.)unicef\.org$/i,
  /(^|\.)worldbank\.org$/i,
  /(^|\.)who\.int$/i,
  /(^|\.)eric\.ed\.gov$/i,
  /(^|\.)doi\.org$/i,
  /(^|\.)waecnigeria\.org$/i,
  /(^|\.)waecdirect\.org$/i,
  /(^|\.)jamb\.gov\.ng$/i,
  /(^|\.)neco\.gov\.ng$/i,
  /(^|\.)nuc\.edu\.ng$/i,
  /(^|\.)nelfund\.gov\.ng$/i,
  /(^|\.)education\.gov\.ng$/i,
  /(^|\.)nabteb\.gov\.ng$/i,
  /(^|\.)trcn\.gov\.ng$/i,
  /(^|\.)tetfund\.gov\.ng$/i,
];

export function isOfficialEducationHost(rawUrl: string): boolean {
  const safe = parseSafeExternalUrl(rawUrl);
  if (!safe) return false;
  try {
    const hostname = new URL(safe).hostname.toLowerCase();
    return OFFICIAL_EDU_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
  } catch {
    return false;
  }
}

export function detectEducationRedFlags(
  claimText: string,
  submittedUrls: string[],
  category?: string
): { scamRiskLevel: ScamRiskLevel; redFlags: string[]; isEducationSensitive: boolean } {
  const lower = claimText.toLowerCase();
  const flags: string[] = [];

  const isEduTopic =
    category === "Scholarships & Aid" ||
    category === "Admissions & Exams" ||
    category === "School Policies & Fees" ||
    category === "Accreditation & Degrees" ||
    /\b(scholarship|bursary|grant|student loan|nelfund|tuition|admission|jamb|waec|neco|nabteb|cut-?off|resumption|exam leak|expo|university|college|school|accreditation|degree|certificate|matric|utme|post-utme|nysc|nuc|ministry of education|tetfund|stipend)\b/i.test(
      claimText
    );

  // Payment / bank / upfront fee traps
  if (
    /\b(pay|send|transfer|deposit)\b.{0,40}\b(fee|money|naira|dollar|account|opay|palmpay|kuda|bank|processing|scratch card)\b/i.test(
      claimText
    ) ||
    /\b(processing fee|activation fee|clearance fee|registration fee via|personal account)\b/i.test(lower)
  ) {
    flags.push("Mentions sending money or paying an upfront fee to process an education offer or exam.");
  }

  // Personal data / phishing traps
  if (
    /\b(bvn|nin|atm card|pin|cvv|password|otp|bank details|card number)\b/i.test(lower)
  ) {
    flags.push("Requests sensitive personal or banking details (e.g., BVN, NIN, OTP, or card data).");
  }

  // Urgency / viral forwarding traps
  if (
    /\b(forward to \d+|share to \d+ groups|apply now before|closes today|last chance today|urgent notice|hurry before|limited slots left)\b/i.test(
      lower
    )
  ) {
    flags.push("Uses high-pressure urgency or asks readers to forward the message to groups.");
  }

  // Exam leak / guaranteed admission claims
  if (
    /\b(leaked (exam|question|paper)|verified expo|100% guaranteed admission|guaranteed scholarship|buy (waec|jamb|neco) result|upgrade (your )?score|change (your )?grade)\b/i.test(
      lower
    )
  ) {
    flags.push("Promises leaked exam papers, grade upgrades, or guaranteed admission/scholarships.");
  }

  // Inspect submitted URLs for shorteners & unofficial blog hosts claiming official authority
  const mentionsOfficialBody =
    /\b(jamb|waec|neco|nabteb|nuc|nelfund|ministry of education|federal government|unesco|unicef|university|scholarship board|tetfund)\b/i.test(
      lower
    );

  for (const rawUrl of submittedUrls) {
    const safe = parseSafeExternalUrl(rawUrl);
    if (!safe) continue;
    try {
      const host = new URL(safe).hostname.toLowerCase().replace(/^www\./, "");
      if (SHORTENER_HOSTS.has(host)) {
        flags.push(`Uses a shortened link (${host}) that hides the true destination website.`);
      }
      if (mentionsOfficialBody && FREE_HOSTING_SUFFIXES.some((suf) => host.endsWith(suf))) {
        flags.push(`Links to a free unofficial blog/page (${host}) rather than an official .gov or .edu portal.`);
      }
    } catch {
      // Skip malformed URL
    }
  }

  const uniqueFlags = Array.from(new Set(flags)).slice(0, 6);
  let scamRiskLevel: ScamRiskLevel = "none";
  if (uniqueFlags.length >= 2 || uniqueFlags.some((f) => f.includes("sensitive personal") || f.includes("leaked exam"))) {
    scamRiskLevel = "high";
  } else if (uniqueFlags.length === 1) {
    scamRiskLevel = "moderate";
  } else if (isEduTopic && (category === "Scholarships & Aid" || category === "Admissions & Exams")) {
    scamRiskLevel = "low";
  }

  return {
    scamRiskLevel,
    redFlags: uniqueFlags,
    isEducationSensitive: isEduTopic,
  };
}

export function extractAcademicSession(text: string): string | undefined {
  const match = text.match(/\b(20[2-3]\d\s*\/\s*20[2-3]\d)\b/);
  if (match) {
    return `${match[1].replace(/\s+/g, "")} session`;
  }
  return undefined;
}
