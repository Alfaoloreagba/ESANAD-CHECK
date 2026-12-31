export type VerdictGrade = "sahih" | "hasan" | "daif" | "mawdu";
export type JournalisticRating =
  | "true"
  | "mostly_true"
  | "mixed"
  | "unverified"
  | "mostly_false"
  | "false";
export type LinkContinuity =
  | "muttasil"
  | "munqati"
  | "mudallas"
  | "unverified"
  | "unknown";
export type RatingLevel = "High" | "Moderate" | "Low" | "Unknown";
export type EvidenceUrlStatus =
  | "verified_citation"
  | "user_provided"
  | "unverified_removed"
  | "none";

export interface GroundedCitation {
  url: string;
  title?: string;
}

export interface ValidatedUrlResult {
  url: string;
  status: EvidenceUrlStatus;
}

export interface UrlValidationSummary {
  verifiedCitationUrls: number;
  userProvidedUrls: number;
  unverifiedUrlsRemoved: number;
  removedUrlsSample: string[];
}

const MAX_STR_SHORT = 160;
const MAX_STR_MED = 600;
const MAX_STR_LONG = 2000;

const PRIVATE_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
  /^\[?::1\]?$/,
  /^\[?::ffff:/i,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80:/i,
];

export function sanitizeControlChars(input: string): string {
  // Strip ASCII control characters except tab/newline/carriage return
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function neutralizePromptDelimiters(input: string): string {
  return sanitizeControlChars(input)
    .replace(/<\/?(?:untrusted_claim_input|untrusted_editor_query|system|instructions?|assistant|developer)[^>]*>/gi, "[redacted-tag]")
    .trim();
}

export function parseSafeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes(".")) {
    return null;
  }
  if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return null;
  }

  return parsed.toString();
}

const TRACKING_QUERY_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "ref_src",
  "ref_url",
]);

export function normalizeUrlKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = "";
    const host = parsed.hostname
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/^mobile\.twitter\.com$/, "x.com")
      .replace(/^twitter\.com$/, "x.com");
    const path = parsed.pathname.replace(/\/+$/, "") || "";
    const filteredParams = new URLSearchParams();
    parsed.searchParams.forEach((value, key) => {
      if (!TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
        filteredParams.append(key, value);
      }
    });
    filteredParams.sort();
    const search = filteredParams.toString();
    return `${host}${path}${search ? `?${search}` : ""}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, "");
  }
}

export function buildUrlVerifier(
  groundedCitations: GroundedCitation[],
  userSourceUrl: string | null
) {
  const groundedMap = new Map<string, string>();
  for (const cite of groundedCitations) {
    const safe = parseSafeExternalUrl(cite.url);
    if (safe) {
      groundedMap.set(normalizeUrlKey(safe), safe);
    }
  }

  const safeUserUrl = userSourceUrl ? parseSafeExternalUrl(userSourceUrl) : null;
  const userKey = safeUserUrl ? normalizeUrlKey(safeUserUrl) : null;

  const summary: UrlValidationSummary = {
    verifiedCitationUrls: 0,
    userProvidedUrls: 0,
    unverifiedUrlsRemoved: 0,
    removedUrlsSample: [],
  };

  const verify = (raw: unknown): ValidatedUrlResult => {
    if (typeof raw !== "string" || !raw.trim()) {
      return { url: "", status: "none" };
    }
    const safe = parseSafeExternalUrl(raw);
    if (!safe) {
      summary.unverifiedUrlsRemoved += 1;
      if (summary.removedUrlsSample.length < 6) {
        summary.removedUrlsSample.push(raw.trim().slice(0, 120));
      }
      return { url: "", status: "unverified_removed" };
    }

    const key = normalizeUrlKey(safe);
    const matchedGrounded = groundedMap.get(key);
    if (matchedGrounded) {
      summary.verifiedCitationUrls += 1;
      return { url: matchedGrounded, status: "verified_citation" };
    }

    if (userKey && key === userKey && safeUserUrl) {
      summary.userProvidedUrls += 1;
      return { url: safeUserUrl, status: "user_provided" };
    }

    summary.unverifiedUrlsRemoved += 1;
    if (summary.removedUrlsSample.length < 6) {
      summary.removedUrlsSample.push(safe.slice(0, 120));
    }
    return { url: "", status: "unverified_removed" };
  };

  return { verify, summary };
}

function asString(val: unknown, fallback: string, maxLen = MAX_STR_MED): string {
  if (typeof val !== "string") return fallback;
  const cleaned = sanitizeControlChars(val).trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

function asIntScore(val: unknown, fallback: number): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.max(0, Math.min(100, Math.round(val)));
  }
  return fallback;
}

function asEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

const VERDICT_GRADES = ["sahih", "hasan", "daif", "mawdu"] as const;
const JOURNALISTIC_RATINGS = [
  "true",
  "mostly_true",
  "mixed",
  "unverified",
  "mostly_false",
  "false",
] as const;
const LINK_CONTINUITIES = [
  "muttasil",
  "munqati",
  "mudallas",
  "unverified",
  "unknown",
] as const;
const RATING_LEVELS = ["High", "Moderate", "Low", "Unknown"] as const;
const STANCES = ["Corroborates", "Contextualizes", "Contradicts", "Originates"] as const;
const EVIDENCE_KINDS = ["corroboration", "contradiction", "context"] as const;
const SEVERITIES = ["Critical", "Material", "Minor"] as const;
const CATEGORIES = [
  "Admissions & Exams",
  "Scholarships & Aid",
  "School Policies & Fees",
  "Accreditation & Degrees",
  "Curriculum & Science",
  "Campus Safety & EdTech",
  "Public Policy",
  "Science & Health",
  "Historical & Quotes",
  "Economics & Trade",
  "Media & Viral",
  "Geopolitics",
] as const;

const VERDICT_LABELS: Record<VerdictGrade, string> = {
  sahih: "Verified (Sahih)",
  hasan: "Supported (Hasan)",
  daif: "Weak Provenance (Da'if)",
  mawdu: "Fabricated (Mawdu')",
};

const JOURNALISTIC_LABELS: Record<JournalisticRating, string> = {
  true: "True",
  mostly_true: "Mostly True",
  mixed: "Mixed Evidence",
  unverified: "Insufficient Evidence",
  mostly_false: "Mostly False",
  false: "False",
};

function deriveJournalisticFromGrade(grade: VerdictGrade): JournalisticRating {
  switch (grade) {
    case "sahih":
      return "true";
    case "hasan":
      return "mostly_true";
    case "mawdu":
      return "false";
    case "daif":
    default:
      return "unverified";
  }
}

export function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function validateAndNormalizeVerifyReport(
  raw: unknown,
  submittedClaim: string,
  groundedCitations: GroundedCitation[],
  userSourceUrl: string | null
) {
  if (!isPlainObject(raw)) {
    throw new Error("The verification model returned an invalid JSON structure.");
  }

  const { verify, summary: urlValidation } = buildUrlVerifier(
    groundedCitations,
    userSourceUrl
  );

  const rawProv = isPlainObject(raw.provenanceAssessment) ? raw.provenanceAssessment : {};
  const verdictGrade = asEnum<VerdictGrade>(
    rawProv.grade ?? raw.verdictGrade,
    VERDICT_GRADES,
    "daif"
  );
  const verdictLabel = VERDICT_LABELS[verdictGrade];

  const rawJournalistic = isPlainObject(raw.journalisticVerdict)
    ? raw.journalisticVerdict
    : {};
  const journalisticRating = asEnum<JournalisticRating>(
    rawJournalistic.rating,
    JOURNALISTIC_RATINGS,
    deriveJournalisticFromGrade(verdictGrade)
  );
  const journalisticLabel = JOURNALISTIC_LABELS[journalisticRating];

  const rawMatn = isPlainObject(raw.matnAnalysis) ? raw.matnAnalysis : {};
  const textualDistortions = Array.isArray(rawMatn.textualDistortions)
    ? rawMatn.textualDistortions
        .filter((d): d is string => typeof d === "string" && d.trim().length > 0)
        .slice(0, 8)
        .map((d) => asString(d, "", MAX_STR_MED))
        .filter(Boolean)
    : [];

  // Validate Isnad chain — never fabricate filler nodes; sort chronologically by order
  const rawChain = Array.isArray(raw.isnadChain) ? raw.isnadChain.slice(0, 8) : [];
  const isnadChain = rawChain
    .filter(isPlainObject)
    .map((node, idx) => {
      const checkedUrl = verify(node.citationUrl);
      const linkStatus = asEnum<LinkContinuity>(
        node.linkStatus,
        LINK_CONTINUITIES,
        "unknown"
      );
      const relationshipVerified =
        linkStatus === "muttasil" &&
        checkedUrl.url.length > 0 &&
        (checkedUrl.status === "verified_citation" || checkedUrl.status === "user_provided")
          ? Boolean(node.relationshipVerified ?? true)
          : false;

      return {
        id: asString(node.id, `link-${idx + 1}`, 48),
        order:
          typeof node.order === "number" && Number.isFinite(node.order) && node.order > 0
            ? Math.round(node.order)
            : idx + 1,
        stage: asString(node.stage, "Unconfirmed Stage", MAX_STR_SHORT),
        transmitter: asString(
          node.transmitter,
          "Undocumented Origin",
          MAX_STR_SHORT
        ),
        role: asString(node.role, "Unknown Role", MAX_STR_SHORT),
        date: asString(node.date, "Unknown date", 64),
        locationOrMedium: asString(node.locationOrMedium, "Not documented", MAX_STR_SHORT),
        linkStatus,
        adalahRating: asEnum<RatingLevel>(node.adalahRating, RATING_LEVELS, "Unknown"),
        dabtRating: asEnum<RatingLevel>(node.dabtRating, RATING_LEVELS, "Unknown"),
        summary: asString(
          node.summary,
          "Insufficient retrieved evidence to verify this transmission step.",
          MAX_STR_LONG
        ),
        evidenceBasis: asString(
          node.evidenceBasis,
          checkedUrl.url
            ? "Supported by linked citation or submitted reference."
            : "No direct verifiable URL retrieved for this link; treated as unverified.",
          MAX_STR_MED
        ),
        relationshipVerified,
        citationUrl: checkedUrl.url,
        urlStatus: checkedUrl.status,
      };
    })
    .sort((a, b) => a.order - b.order);

  // Claim-by-claim decomposition
  const rawBreakdown = Array.isArray(raw.claimBreakdown)
    ? raw.claimBreakdown.slice(0, 8)
    : [];
  const claimBreakdown = rawBreakdown
    .filter(isPlainObject)
    .map((item, idx) => {
      const rating = asEnum<JournalisticRating>(
        item.rating,
        JOURNALISTIC_RATINGS,
        "unverified"
      );
      const rawUrls = Array.isArray(item.sourceUrls) ? item.sourceUrls.slice(0, 4) : [];
      const verifiedUrls: Array<{ url: string; origin: "verified_citation" | "user_provided" }> = [];
      for (const candidateUrl of rawUrls) {
        const res = verify(candidateUrl);
        if (
          res.url &&
          (res.status === "verified_citation" || res.status === "user_provided")
        ) {
          if (!verifiedUrls.some((u) => u.url === res.url)) {
            verifiedUrls.push({ url: res.url, origin: res.status });
          }
        }
      }
      const sourceNames = Array.isArray(item.supportingSources)
        ? item.supportingSources
            .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
            .slice(0, 5)
            .map((s) => asString(s, "", 120))
            .filter(Boolean)
        : [];

      return {
        id: asString(item.id, `prop-${idx + 1}`, 48),
        proposition: asString(item.proposition, submittedClaim, MAX_STR_MED),
        rating,
        ratingLabel: JOURNALISTIC_LABELS[rating],
        evidenceSummary: asString(
          item.evidenceSummary,
          "Requires additional primary evidence to verify independently.",
          MAX_STR_LONG
        ),
        supportingSources: sourceNames,
        verifiedUrls,
        statusNote: asString(item.statusNote, "", MAX_STR_SHORT),
      };
    });

  // Ensure at least one factual proposition exists for claim-by-claim transparency
  const finalClaimBreakdown =
    claimBreakdown.length > 0
      ? claimBreakdown
      : [
          {
            id: "prop-1",
            proposition: asString(rawMatn.coreAssertion, submittedClaim, MAX_STR_MED),
            rating: journalisticRating,
            ratingLabel: journalisticLabel,
            evidenceSummary: asString(
              rawMatn.verifiedRecord,
              "Primary evidence summary pending further editorial review.",
              MAX_STR_LONG
            ),
            supportingSources: [],
            verifiedUrls: [],
            statusNote: "Primary single proposition",
          },
        ];

  // Transparent source credibility assessments with per-criterion evidentiary basis
  const rawSources = Array.isArray(raw.sourceAssessments)
    ? raw.sourceAssessments.slice(0, 10)
    : [];
  const sourceAssessments = rawSources.filter(isPlainObject).map((src, idx) => {
    const checkedUrl = verify(src.url);
    const rawBasis = isPlainObject(src.criteriaBasis) ? src.criteriaBasis : {};
    return {
      id: asString(src.id, `src-${idx + 1}`, 48),
      name: asString(src.name, "Unnamed Source", MAX_STR_SHORT),
      url: checkedUrl.url,
      urlStatus: checkedUrl.status,
      sourceType: asString(src.sourceType, "Unclassified Source", MAX_STR_SHORT),
      independence: asIntScore(src.independence, 50),
      precision: asIntScore(src.precision, 50),
      primaryAccess: asIntScore(src.primaryAccess, 50),
      transparency: asIntScore(src.transparency, 50),
      corroboration: asIntScore(src.corroboration, 50),
      stance: asEnum(src.stance, STANCES, "Contextualizes"),
      notes: asString(
        src.notes,
        "Limited metadata retrieved; score reflects cautious baseline.",
        MAX_STR_MED
      ),
      criteriaBasis: {
        independence: asString(
          rawBasis.independence,
          "Assessed from institutional type and disclosed ownership/mandate.",
          260
        ),
        precision: asString(
          rawBasis.precision,
          "Assessed from specificity of dates, figures, and attribution fidelity.",
          260
        ),
        primaryAccess: asString(
          rawBasis.primaryAccess,
          "Assessed from whether the source directly publishes or inspects primary records.",
          260
        ),
        transparency: asString(
          rawBasis.transparency,
          "Assessed from availability of citations, methodology, or author accountability.",
          260
        ),
        corroboration: asString(
          rawBasis.corroboration,
          "Assessed from agreement with independent retrieved sources.",
          260
        ),
      },
    };
  });

  const rawEvidence = Array.isArray(raw.evidenceCrossChecks)
    ? raw.evidenceCrossChecks.slice(0, 12)
    : [];
  const evidenceCrossChecks = rawEvidence.filter(isPlainObject).map((ev, idx) => {
    const checkedUrl = verify(ev.sourceUrl);
    return {
      id: asString(ev.id, `ev-${idx + 1}`, 48),
      kind: asEnum(ev.kind, EVIDENCE_KINDS, "context"),
      title: asString(ev.title, "Cross-Checked Finding", MAX_STR_SHORT),
      detail: asString(ev.detail, "", MAX_STR_LONG),
      sourceName: asString(ev.sourceName, "Retrieved Source", MAX_STR_SHORT),
      sourceUrl: checkedUrl.url,
      urlStatus: checkedUrl.status,
      date: asString(ev.date, "Undated", 64),
    };
  });

  const rawDefects = Array.isArray(raw.defectsIdentified)
    ? raw.defectsIdentified.slice(0, 10)
    : [];
  const defectsIdentified = rawDefects.filter(isPlainObject).map((d) => ({
    term: asString(d.term, "Evidentiary Defect", MAX_STR_SHORT),
    severity: asEnum(d.severity, SEVERITIES, "Material"),
    explanation: asString(d.explanation, "", MAX_STR_MED),
  }));

  const humanReviewQuestions = Array.isArray(raw.humanReviewQuestions)
    ? raw.humanReviewQuestions
        .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
        .slice(0, 5)
        .map((q) => asString(q, "", 320))
        .filter(Boolean)
    : [
        "Verify primary source records directly before human editorial certification.",
        "Confirm whether unknown or unverified transmission links have newly documented origins.",
      ];

  const chainCompletenessRaw = rawProv.chainCompleteness;
  const knownConnected = isnadChain.filter(
    (l) => l.linkStatus === "muttasil" && l.relationshipVerified
  ).length;
  const hasGapOrUnverified = isnadChain.some(
    (l) =>
      l.linkStatus === "unknown" ||
      l.linkStatus === "munqati" ||
      l.linkStatus === "mudallas" ||
      l.linkStatus === "unverified" ||
      !l.relationshipVerified
  );
  const inferredCompleteness =
    isnadChain.length === 0 || knownConnected === 0
      ? "incomplete"
      : !hasGapOrUnverified && knownConnected === isnadChain.length
      ? "complete"
      : "partial";
  const requestedCompleteness = asEnum(
    chainCompletenessRaw,
    ["complete", "partial", "incomplete"] as const,
    inferredCompleteness
  );
  // Never allow a chain with missing/unverified links to be reported as "complete"
  const chainCompleteness =
    requestedCompleteness === "complete" && inferredCompleteness !== "complete"
      ? inferredCompleteness
      : requestedCompleteness;

  const seenGroundedKeys = new Set<string>();
  const normalizedGroundedCitations = groundedCitations
    .map((c) => {
      const safe = parseSafeExternalUrl(c.url);
      if (!safe) return null;
      const key = normalizeUrlKey(safe);
      if (seenGroundedKeys.has(key)) return null;
      seenGroundedKeys.add(key);
      return {
        url: safe,
        title: typeof c.title === "string" ? asString(c.title, safe, MAX_STR_SHORT) : undefined,
      };
    })
    .filter((c): c is { url: string; title: string | undefined } => c !== null);

  return {
    report: {
      headline: asString(raw.headline, "Preliminary Verification Dossier", MAX_STR_SHORT),
      category: asEnum(raw.category, CATEGORIES, "Public Policy"),
      verdictGrade,
      verdictLabel,
      confidenceScore: asIntScore(raw.confidenceScore, 50),
      journalisticVerdict: {
        rating: journalisticRating,
        label: journalisticLabel,
        rationale: asString(
          rawJournalistic.rationale,
          "Based on retrieved factual evidence; pending human editorial certification.",
          MAX_STR_MED
        ),
      },
      provenanceAssessment: {
        grade: verdictGrade,
        label: verdictLabel,
        chainCompleteness,
        rationale: asString(
          rawProv.rationale,
          "Reflects the traceability and completeness of documented source transmission links.",
          MAX_STR_MED
        ),
      },
      executiveSummary: asString(
        raw.executiveSummary,
        "Preliminary automated evidence review completed; routed to the Human Review Desk for editorial confirmation.",
        MAX_STR_LONG
      ),
      matnAnalysis: {
        coreAssertion: asString(rawMatn.coreAssertion, submittedClaim, MAX_STR_LONG),
        verifiedRecord: asString(
          rawMatn.verifiedRecord,
          "See verified citations and claim-by-claim findings.",
          MAX_STR_LONG
        ),
        textualDistortions,
        contextNotes: asString(rawMatn.contextNotes, "", MAX_STR_LONG),
      },
      claimBreakdown: finalClaimBreakdown,
      isnadChain,
      sourceAssessments,
      evidenceCrossChecks,
      defectsIdentified,
      humanReviewQuestions,
      urlValidation,
    },
    groundedCitations: normalizedGroundedCitations,
  };
}

export function validateAndNormalizeCrossCheck(
  raw: unknown,
  groundedCitations: GroundedCitation[]
) {
  if (!isPlainObject(raw)) {
    throw new Error("Cross-check model returned an invalid JSON structure.");
  }

  const { verify, summary: urlValidation } = buildUrlVerifier(groundedCitations, null);
  const rawSources = Array.isArray(raw.sources) ? raw.sources.slice(0, 6) : [];
  const sources = rawSources
    .filter(isPlainObject)
    .map((src) => {
      const checkedUrl = verify(src.url);
      return {
        name: asString(src.name, "Retrieved Source", MAX_STR_SHORT),
        url: checkedUrl.url,
        urlStatus: checkedUrl.status,
        date: asString(src.date, new Date().toISOString().slice(0, 10), 64),
      };
    });

  const seenCrossCheckKeys = new Set<string>();
  const normalizedGroundedCitations = groundedCitations
    .map((c) => {
      const safe = parseSafeExternalUrl(c.url);
      if (!safe) return null;
      const key = normalizeUrlKey(safe);
      if (seenCrossCheckKeys.has(key)) return null;
      seenCrossCheckKeys.add(key);
      return {
        url: safe,
        title: typeof c.title === "string" ? asString(c.title, safe, MAX_STR_SHORT) : undefined,
      };
    })
    .filter((c): c is { url: string; title: string | undefined } => c !== null);

  return {
    finding: {
      findingTitle: asString(raw.findingTitle, "Targeted Cross-Check Finding", MAX_STR_SHORT),
      kind: asEnum(raw.kind, EVIDENCE_KINDS, "context"),
      summary: asString(raw.summary, "No decisive primary evidence retrieved.", MAX_STR_LONG),
      recommendedImpact: asString(
        raw.recommendedImpact,
        "Human editor should review this finding alongside existing sources.",
        MAX_STR_MED
      ),
      sources,
      urlValidation,
    },
    groundedCitations: normalizedGroundedCitations,
  };
}
