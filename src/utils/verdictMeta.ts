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
      "Provenance rubric: unbroken chain to primary record with independent corroboration and no material textual defects.",
    inkClass: "text-[#0F6A3C]",
    ruleClass: "border-[#0F6A3C]",
    softSurfaceClass: "bg-[#0F6A3C]/[0.05]",
  },
  hasan: {
    grade: "hasan",
    arabicTerm: "Hasan",
    englishLabel: "Substantiated",
    fullLabel: "Substantiated (Hasan)",
    shortDescription:
      "Provenance rubric: credible transmission lineage supporting the core claim with minor precision or archival caveats.",
    inkClass: "text-[#1436A0]",
    ruleClass: "border-[#1436A0]",
    softSurfaceClass: "bg-[#1436A0]/[0.05]",
  },
  daif: {
    grade: "daif",
    arabicTerm: "Da'if",
    englishLabel: "Weak / Unverified",
    fullLabel: "Weak / Unverified (Da'if)",
    shortDescription:
      "Provenance rubric: incomplete, broken, or unattributed chain lacking traceable primary evidence or corroboration.",
    inkClass: "text-[#B45309]",
    ruleClass: "border-[#B45309]",
    softSurfaceClass: "bg-[#B45309]/[0.06]",
  },
  mawdu: {
    grade: "mawdu",
    arabicTerm: "Mawdu'",
    englishLabel: "Fabricated / False",
    fullLabel: "Fabricated / False (Mawdu')",
    shortDescription:
      "Provenance rubric: directly contradicted by primary records, misattributed origin, or demonstrably false fabrication.",
    inkClass: "text-[#B91C1C]",
    ruleClass: "border-[#B91C1C]",
    softSurfaceClass: "bg-[#B91C1C]/[0.05]",
  },
  muallaq: {
    grade: "muallaq",
    arabicTerm: "Mu'allaq",
    englishLabel: "Disputed / Needs Review",
    fullLabel: "Disputed / Needs Review (Mu'allaq)",
    shortDescription:
      "Provenance rubric: authoritative sources conflict or transmission links remain incomplete, requiring human adjudication.",
    inkClass: "text-[#334155]",
    ruleClass: "border-[#4C5B73]",
    softSurfaceClass: "bg-[#334155]/[0.06]",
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
    description: "Primary records and independent sources confirm all material factual elements.",
  },
  mostly_true: {
    rating: "mostly_true",
    label: "Mostly True",
    shortLabel: "Mostly True",
    inkClass: "text-[#1436A0]",
    ruleClass: "border-[#1436A0]",
    softSurfaceClass: "bg-[#1436A0]/[0.05]",
    description: "Core claim is factually supported, with minor omissions or rounding nuances.",
  },
  mixed: {
    rating: "mixed",
    label: "Mixed / Partly Supported",
    shortLabel: "Mixed",
    inkClass: "text-[#B45309]",
    ruleClass: "border-[#B45309]",
    softSurfaceClass: "bg-[#B45309]/[0.06]",
    description: "Some factual elements are verified while others are contradicted, exaggerated, or missing context.",
  },
  unverified: {
    rating: "unverified",
    label: "Unverified / Insufficient Evidence",
    shortLabel: "Unverified",
    inkClass: "text-[#334155]",
    ruleClass: "border-[#4C5B73]",
    softSurfaceClass: "bg-[#334155]/[0.06]",
    description: "Available primary evidence is insufficient to prove or disprove the claim reliably.",
  },
  mostly_false: {
    rating: "mostly_false",
    label: "Mostly False",
    shortLabel: "Mostly False",
    inkClass: "text-[#9A3412]",
    ruleClass: "border-[#9A3412]",
    softSurfaceClass: "bg-[#9A3412]/[0.05]",
    description: "Contains a narrow factual element, but the central assertion misleads or fails verification.",
  },
  false: {
    rating: "false",
    label: "False",
    shortLabel: "False",
    inkClass: "text-[#B91C1C]",
    ruleClass: "border-[#B91C1C]",
    softSurfaceClass: "bg-[#B91C1C]/[0.05]",
    description: "Authoritative primary records directly contradict the factual claim or attribution.",
  },
};

export const LINK_STATUS_META: Record<
  LinkContinuity,
  { label: string; arabicTerm: string; inkClass: string; connectorDashed: boolean }
> = {
  muttasil: {
    label: "Evidence-Linked",
    arabicTerm: "Muttasil",
    inkClass: "text-[#0F6A3C]",
    connectorDashed: false,
  },
  munqati: {
    label: "Broken Link / Gap",
    arabicTerm: "Munqati'",
    inkClass: "text-[#B91C1C]",
    connectorDashed: true,
  },
  mudallas: {
    label: "Concealed / Distorted Attribution",
    arabicTerm: "Mudallas",
    inkClass: "text-[#B45309]",
    connectorDashed: true,
  },
  unverified: {
    label: "Unverified Transmission",
    arabicTerm: "Majhul",
    inkClass: "text-[#4C5B73]",
    connectorDashed: true,
  },
  unknown: {
    label: "Unknown / Undocumented Link",
    arabicTerm: "Unknown",
    inkClass: "text-[#334155]",
    connectorDashed: true,
  },
};

export const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; isHumanCertified: boolean; inkClass: string }
> = {
  pending_review: {
    label: "AI Preliminary · Awaiting Human Review",
    isHumanCertified: false,
    inkClass: "text-[#B45309]",
  },
  in_peer_review: {
    label: "AI Preliminary · In Human Peer Review",
    isHumanCertified: false,
    inkClass: "text-[#1436A0]",
  },
  certified: {
    label: "Human Certified",
    isHumanCertified: true,
    inkClass: "text-[#0F6A3C]",
  },
  amended: {
    label: "Human Amended & Certified",
    isHumanCertified: true,
    inkClass: "text-[#1436A0]",
  },
};

export const URL_STATUS_META: Record<EvidenceUrlStatus, { label: string; inkClass: string }> = {
  verified_citation: {
    label: "Verified search citation",
    inkClass: "text-[#0F6A3C]",
  },
  user_provided: {
    label: "User-provided reference",
    inkClass: "text-[#1436A0]",
  },
  unverified_removed: {
    label: "Unverified URL omitted",
    inkClass: "text-[#B45309]",
  },
  none: {
    label: "No link retrieved",
    inkClass: "text-[#4C5B73]",
  },
};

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
    muallaq: "unverified",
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
