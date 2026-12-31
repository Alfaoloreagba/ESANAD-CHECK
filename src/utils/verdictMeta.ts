import type {
  EvidenceUrlStatus,
  JournalisticRating,
  JournalisticVerdict,
  LinkContinuity,
  ProvenanceAssessment,
  ReviewStatus,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";

export interface VerdictMeta {
  grade: VerdictGrade;
  arabicTerm: string;
  englishLabel: string;
  fullLabel: string;
  shortDescription: string;
  inkClass: string;
  ruleClass: string;
  softSurfaceClass: string;
}

export const VERDICT_META: Record<VerdictGrade, VerdictMeta> = {
  sahih: {
    grade: "sahih",
    arabicTerm: "Sahih",
    englishLabel: "Verified",
    fullLabel: "Verified (Sahih)",
    shortDescription:
      "Unbroken chain back to an original record, backed by independent sources with no major text errors.",
    inkClass: "text-[#0F6A3C]",
    ruleClass: "border-[#0F6A3C]",
    softSurfaceClass: "bg-[#0F6A3C]/[0.05]",
  },
  hasan: {
    grade: "hasan",
    arabicTerm: "Hasan",
    englishLabel: "Supported",
    fullLabel: "Supported (Hasan)",
    shortDescription:
      "Credible source trail supporting the core claim, with minor precision or archival gaps.",
    inkClass: "text-[#1436A0]",
    ruleClass: "border-[#1436A0]",
    softSurfaceClass: "bg-[#1436A0]/[0.05]",
  },
  daif: {
    grade: "daif",
    arabicTerm: "Da'if",
    englishLabel: "Weak Provenance",
    fullLabel: "Weak Provenance (Da'if)",
    shortDescription:
      "Incomplete, broken, or unnamed source trail lacking traceable primary records or independent checks.",
    inkClass: "text-[#B45309]",
    ruleClass: "border-[#B45309]",
    softSurfaceClass: "bg-[#B45309]/[0.06]",
  },
  mawdu: {
    grade: "mawdu",
    arabicTerm: "Mawdu'",
    englishLabel: "Fabricated",
    fullLabel: "Fabricated (Mawdu')",
    shortDescription:
      "Directly contradicted by original records, falsely attributed, or clearly made up.",
    inkClass: "text-[#B91C1C]",
    ruleClass: "border-[#B91C1C]",
    softSurfaceClass: "bg-[#B91C1C]/[0.05]",
  },
};

export interface JournalisticRatingMeta {
  rating: JournalisticRating;
  label: string;
  shortLabel: string;
  inkClass: string;
  ruleClass: string;
  softSurfaceClass: string;
  description: string;
}

export const JOURNALISTIC_RATING_META: Record<JournalisticRating, JournalisticRatingMeta> = {
  true: {
    rating: "true",
    label: "True",
    shortLabel: "True",
    inkClass: "text-[#0F6A3C]",
    ruleClass: "border-[#0F6A3C]",
    softSurfaceClass: "bg-[#0F6A3C]/[0.05]",
    description: "Original records and independent sources confirm every key fact.",
  },
  mostly_true: {
    rating: "mostly_true",
    label: "Mostly True",
    shortLabel: "Mostly True",
    inkClass: "text-[#1436A0]",
    ruleClass: "border-[#1436A0]",
    softSurfaceClass: "bg-[#1436A0]/[0.05]",
    description: "The main claim is supported, with minor missing details or rounding.",
  },
  mixed: {
    rating: "mixed",
    label: "Mixed Evidence",
    shortLabel: "Mixed",
    inkClass: "text-[#B45309]",
    ruleClass: "border-[#B45309]",
    softSurfaceClass: "bg-[#B45309]/[0.06]",
    description: "Some parts check out, while others are exaggerated, contradicted, or lack context.",
  },
  unverified: {
    rating: "unverified",
    label: "Insufficient Evidence",
    shortLabel: "Insufficient",
    inkClass: "text-[#334155]",
    ruleClass: "border-[#4C5B73]",
    softSurfaceClass: "bg-[#334155]/[0.06]",
    description: "Available reliable evidence is not enough to prove or disprove the claim.",
  },
  mostly_false: {
    rating: "mostly_false",
    label: "Mostly False",
    shortLabel: "Mostly False",
    inkClass: "text-[#9A3412]",
    ruleClass: "border-[#9A3412]",
    softSurfaceClass: "bg-[#9A3412]/[0.05]",
    description: "Includes a small true detail, but the main point misleads or fails checks.",
  },
  false: {
    rating: "false",
    label: "False",
    shortLabel: "False",
    inkClass: "text-[#B91C1C]",
    ruleClass: "border-[#B91C1C]",
    softSurfaceClass: "bg-[#B91C1C]/[0.05]",
    description: "Reliable original records directly contradict the claim or its attribution.",
  },
};

export const LINK_STATUS_META: Record<
  LinkContinuity,
  { label: string; arabicTerm?: string; inkClass: string; connectorDashed: boolean }
> = {
  muttasil: {
    label: "Connected Link",
    arabicTerm: "Muttasil",
    inkClass: "text-[#0F6A3C]",
    connectorDashed: false,
  },
  munqati: {
    label: "Broken Link",
    arabicTerm: "Munqati'",
    inkClass: "text-[#B91C1C]",
    connectorDashed: true,
  },
  mudallas: {
    label: "Obscured Attribution",
    arabicTerm: "Mudallas",
    inkClass: "text-[#B45309]",
    connectorDashed: true,
  },
  unverified: {
    label: "Unverified Source",
    arabicTerm: "Majhul",
    inkClass: "text-[#4C5B73]",
    connectorDashed: true,
  },
  unknown: {
    label: "Undocumented Link",
    inkClass: "text-[#334155]",
    connectorDashed: true,
  },
};

export const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; isHumanCertified: boolean; inkClass: string }
> = {
  pending_review: {
    label: "AI Preliminary · Pending Review",
    isHumanCertified: false,
    inkClass: "text-[#B45309]",
  },
  in_peer_review: {
    label: "AI Preliminary · In Peer Review",
    isHumanCertified: false,
    inkClass: "text-[#1436A0]",
  },
  certified: {
    label: "Human Certified",
    isHumanCertified: true,
    inkClass: "text-[#0F6A3C]",
  },
  amended: {
    label: "Amended & Certified",
    isHumanCertified: true,
    inkClass: "text-[#1436A0]",
  },
};

export const URL_STATUS_META: Record<EvidenceUrlStatus, { label: string; inkClass: string }> = {
  verified_citation: {
    label: "Verified search source",
    inkClass: "text-[#0F6A3C]",
  },
  user_provided: {
    label: "User reference",
    inkClass: "text-[#1436A0]",
  },
  unverified_removed: {
    label: "Unverified link removed",
    inkClass: "text-[#B45309]",
  },
  none: {
    label: "No link retrieved",
    inkClass: "text-[#4C5B73]",
  },
};

export const CHAIN_COMPLETENESS_LABELS: Record<
  ProvenanceAssessment["chainCompleteness"],
  string
> = {
  complete: "Complete",
  partial: "Partial",
  incomplete: "Incomplete",
};

export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  editor: "Editor",
  member: "Member",
};

export const VERIFICATION_CHECKLIST_ITEMS = [
  {
    key: "primarySourceInspected" as const,
    label: "Original source checked",
    detail: "Original record (Asl) or its absence directly inspected",
  },
  {
    key: "chainGapsConfirmed" as const,
    label: "Source chain gaps confirmed",
    detail: "Every transmission link and gap (Inqita') confirmed",
  },
  {
    key: "sourceIndependenceAudited" as const,
    label: "Source independence checked",
    detail: "Cited sources reviewed for independence and conflicts of interest",
  },
  {
    key: "verbatimQuotesVerified" as const,
    label: "Quotes and figures matched",
    detail: "Exact quotes, dates, and numbers checked against original records",
  },
] as const;

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : plural ?? `${singular}s`;
}

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function deriveJournalisticVerdict(dossier: VerificationDossier): JournalisticVerdict {
  if (dossier.journalisticVerdict) {
    return dossier.journalisticVerdict;
  }
  const ratingMap: Record<VerdictGrade, JournalisticRating> = {
    sahih: "true",
    hasan: "mostly_true",
    daif: "unverified",
    mawdu: "false",
  };
  const rating = ratingMap[dossier.verdictGrade];
  return {
    rating,
    label: JOURNALISTIC_RATING_META[rating].label,
    rationale: dossier.executiveSummary,
  };
}

export function deriveProvenanceAssessment(dossier: VerificationDossier): ProvenanceAssessment {
  if (dossier.provenanceAssessment) {
    return dossier.provenanceAssessment;
  }
  const connected = dossier.isnadChain.filter((l) => l.linkStatus === "muttasil").length;
  const total = dossier.isnadChain.length;
  const chainCompleteness =
    total === 0 || connected === 0
      ? "incomplete"
      : connected === total
      ? "complete"
      : "partial";

  return {
    grade: dossier.verdictGrade,
    label: VERDICT_META[dossier.verdictGrade].fullLabel,
    chainCompleteness,
    rationale: VERDICT_META[dossier.verdictGrade].shortDescription,
  };
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return "Undated";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrDate;
  }
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function computeCompositeCredibility(src: {
  independence: number;
  precision: number;
  primaryAccess: number;
  transparency: number;
  corroboration: number;
}): number {
  return Math.round(
    src.independence * 0.2 +
      src.precision * 0.25 +
      src.primaryAccess * 0.25 +
      src.transparency * 0.15 +
      src.corroboration * 0.15
  );
}
