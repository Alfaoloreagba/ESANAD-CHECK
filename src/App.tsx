import React, { useEffect, useState } from "react";
import type {
  AppView,
  DetectedInputType,
  EvidenceCrossCheck,
  ExtractedEvidenceSummary,
  HumanReviewRecord,
  IsnadLink,
  JournalisticRating,
  ReviewStatus,
  SourceAssessment,
  SubmittedAttachmentMeta,
  VerdictGrade,
  VerificationDossier,
} from "./types/esanad";
import { EDITORIAL_IMAGES, SEED_DOSSIERS } from "./data/seedDossiers";
import {
  deriveJournalisticVerdict,
  JOURNALISTIC_RATING_META,
  VERDICT_META,
} from "./utils/verdictMeta";
import { TopBar } from "./components/TopBar";
import {
  ClaimIntakeView,
  type UnifiedVerificationSubmission,
} from "./components/ClaimIntakeView";
import { DossierReportView } from "./components/DossierReportView";
import { ArchiveView } from "./components/ArchiveView";
import { HumanReviewDesk } from "./components/HumanReviewDesk";
import { MethodologyView } from "./components/MethodologyView";
import { useLanguage } from "./i18n/LanguageContext";

const STORAGE_KEY = "esanad_check_dossiers_v1";

function loadInitialDossiers(): VerificationDossier[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DOSSIERS;
    const parsed = JSON.parse(raw) as VerificationDossier[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Preserve all user-created dossiers and human review decisions while backfilling
      // newly added evidentiary metadata fields on matching seed records.
      const seedMap = new Map(SEED_DOSSIERS.map((s) => [s.id, s]));
      return parsed.map((item) => {
        const seed = seedMap.get(item.id);
        if (!seed) return item;
        return {
          ...item,
          journalisticVerdict: item.journalisticVerdict ?? seed.journalisticVerdict,
          provenanceAssessment: item.provenanceAssessment ?? seed.provenanceAssessment,
          claimBreakdown:
            item.claimBreakdown && item.claimBreakdown.length > 0
              ? item.claimBreakdown
              : seed.claimBreakdown,
          urlValidation: item.urlValidation ?? seed.urlValidation,
          isnadChain: item.isnadChain.map((link) => {
            const seedLink = seed.isnadChain.find((l) => l.id === link.id);
            if (!seedLink) return link;
            return {
              ...link,
              evidenceBasis: link.evidenceBasis ?? seedLink.evidenceBasis,
              relationshipVerified:
                link.relationshipVerified ?? seedLink.relationshipVerified,
              urlStatus: link.urlStatus ?? seedLink.urlStatus,
            };
          }),
          sourceAssessments: item.sourceAssessments.map((src) => {
            const seedSrc = seed.sourceAssessments.find((s) => s.id === src.id);
            if (!seedSrc) return src;
            return {
              ...src,
              criteriaBasis: src.criteriaBasis ?? seedSrc.criteriaBasis,
              urlStatus: src.urlStatus ?? seedSrc.urlStatus,
            };
          }),
          evidenceCrossChecks: item.evidenceCrossChecks.map((ev) => {
            const seedEv = seed.evidenceCrossChecks.find((e) => e.id === ev.id);
            if (!seedEv) return ev;
            return {
              ...ev,
              urlStatus: ev.urlStatus ?? seedEv.urlStatus,
            };
          }),
        };
      });
    }
    return SEED_DOSSIERS;
  } catch {
    return SEED_DOSSIERS;
  }
}

function normalizeVerdictGrade(raw: unknown): VerdictGrade {
  if (
    raw === "sahih" ||
    raw === "hasan" ||
    raw === "daif" ||
    raw === "mawdu" ||
    raw === "muallaq"
  ) {
    return raw;
  }
  return "muallaq";
}

function buildDossierFromApiResponse(
  claim: string,
  sourceUrl: string,
  apiPayload: {
    report: Record<string, unknown>;
    groundedCitations?: Array<{ url: string; title?: string }>;
    detectedInputType?: DetectedInputType;
    submittedUrls?: string[];
    extractedEvidence?: ExtractedEvidenceSummary;
    analyzedAt?: string;
  },
  existingDossiers: VerificationDossier[],
  submissionMeta?: {
    detectedInputType: DetectedInputType;
    submittedUrls: string[];
    attachments: SubmittedAttachmentMeta[];
  }
): VerificationDossier {
  const report = apiPayload.report ?? {};
  const grade = normalizeVerdictGrade(report.verdictGrade);
  const verdictMeta = VERDICT_META[grade];
  const nowIso = apiPayload.analyzedAt || new Date().toISOString();
  const maxSeq = existingDossiers.reduce((max, item) => {
    const match = item.accessionNumber.match(/(\d+)$/);
    const num = match ? Number.parseInt(match[1], 10) : 0;
    return Number.isFinite(num) && num > max ? num : max;
  }, 421);
  const seq = String(maxSeq + 1).padStart(4, "0");
  const accessionNumber = `ESN-${new Date().getFullYear()}-${seq}`;

  const rawChain = Array.isArray(report.isnadChain) ? report.isnadChain : [];
  const isnadChain: IsnadLink[] = rawChain.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const statusRaw = obj.linkStatus;
    const linkStatus: IsnadLink["linkStatus"] =
      statusRaw === "muttasil" ||
      statusRaw === "munqati" ||
      statusRaw === "mudallas" ||
      statusRaw === "unverified" ||
      statusRaw === "unknown"
        ? statusRaw
        : "unknown";

    const rating = (val: unknown): IsnadLink["adalahRating"] =>
      val === "High" || val === "Moderate" || val === "Low" || val === "Unknown"
        ? val
        : "Unknown";

    const urlStatusRaw = obj.urlStatus;
    const urlStatus: IsnadLink["urlStatus"] =
      urlStatusRaw === "verified_citation" ||
      urlStatusRaw === "user_provided" ||
      urlStatusRaw === "unverified_removed" ||
      urlStatusRaw === "none"
        ? urlStatusRaw
        : undefined;

    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `link-${Date.now()}-${idx + 1}`,
      order: typeof obj.order === "number" ? obj.order : idx + 1,
      stage: typeof obj.stage === "string" ? obj.stage : "Unconfirmed Stage",
      transmitter:
        typeof obj.transmitter === "string"
          ? obj.transmitter
          : "Unknown / Undocumented Origin",
      role: typeof obj.role === "string" ? obj.role : "Unknown",
      date: typeof obj.date === "string" ? obj.date : "Unknown",
      locationOrMedium:
        typeof obj.locationOrMedium === "string" ? obj.locationOrMedium : "Not documented",
      linkStatus,
      adalahRating: rating(obj.adalahRating),
      dabtRating: rating(obj.dabtRating),
      summary: typeof obj.summary === "string" ? obj.summary : "",
      evidenceBasis:
        typeof obj.evidenceBasis === "string" ? obj.evidenceBasis : undefined,
      relationshipVerified:
        typeof obj.relationshipVerified === "boolean"
          ? obj.relationshipVerified
          : undefined,
      citationUrl: typeof obj.citationUrl === "string" ? obj.citationUrl : "",
      urlStatus,
    };
  });

  const clampScore = (val: unknown) => {
    const n = typeof val === "number" ? Math.round(val) : 50;
    return Math.max(0, Math.min(100, n));
  };

  const rawSources = Array.isArray(report.sourceAssessments)
    ? report.sourceAssessments
    : [];
  const sourceAssessments: SourceAssessment[] = rawSources.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const stanceRaw = obj.stance;
    const stance: SourceAssessment["stance"] =
      stanceRaw === "Corroborates" ||
      stanceRaw === "Contextualizes" ||
      stanceRaw === "Contradicts" ||
      stanceRaw === "Originates"
        ? stanceRaw
        : "Contextualizes";
    const basisObj =
      typeof obj.criteriaBasis === "object" && obj.criteriaBasis !== null
        ? (obj.criteriaBasis as Record<string, unknown>)
        : null;
    const urlStatusRaw = obj.urlStatus;
    const urlStatus: SourceAssessment["urlStatus"] =
      urlStatusRaw === "verified_citation" ||
      urlStatusRaw === "user_provided" ||
      urlStatusRaw === "unverified_removed" ||
      urlStatusRaw === "none"
        ? urlStatusRaw
        : undefined;

    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `src-${Date.now()}-${idx + 1}`,
      name: typeof obj.name === "string" ? obj.name : "Cited Source",
      url: typeof obj.url === "string" ? obj.url : "",
      urlStatus,
      sourceType: typeof obj.sourceType === "string" ? obj.sourceType : "Public Source",
      independence: clampScore(obj.independence),
      precision: clampScore(obj.precision),
      primaryAccess: clampScore(obj.primaryAccess),
      transparency: clampScore(obj.transparency),
      corroboration: clampScore(obj.corroboration),
      stance,
      notes: typeof obj.notes === "string" ? obj.notes : "",
      criteriaBasis: basisObj
        ? {
            independence:
              typeof basisObj.independence === "string" ? basisObj.independence : "",
            precision: typeof basisObj.precision === "string" ? basisObj.precision : "",
            primaryAccess:
              typeof basisObj.primaryAccess === "string" ? basisObj.primaryAccess : "",
            transparency:
              typeof basisObj.transparency === "string" ? basisObj.transparency : "",
            corroboration:
              typeof basisObj.corroboration === "string" ? basisObj.corroboration : "",
          }
        : undefined,
    };
  });

  const rawEvidence = Array.isArray(report.evidenceCrossChecks)
    ? report.evidenceCrossChecks
    : [];
  const evidenceCrossChecks: EvidenceCrossCheck[] = rawEvidence.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const kindRaw = obj.kind;
    const kind: EvidenceCrossCheck["kind"] =
      kindRaw === "corroboration" || kindRaw === "contradiction" || kindRaw === "context"
        ? kindRaw
        : "context";
    const urlStatusRaw = obj.urlStatus;
    const urlStatus: EvidenceCrossCheck["urlStatus"] =
      urlStatusRaw === "verified_citation" ||
      urlStatusRaw === "user_provided" ||
      urlStatusRaw === "unverified_removed" ||
      urlStatusRaw === "none"
        ? urlStatusRaw
        : undefined;
    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `ev-${Date.now()}-${idx + 1}`,
      kind,
      title: typeof obj.title === "string" ? obj.title : "Cross-Checked Finding",
      detail: typeof obj.detail === "string" ? obj.detail : "",
      sourceName: typeof obj.sourceName === "string" ? obj.sourceName : "Grounded Source",
      sourceUrl: typeof obj.sourceUrl === "string" ? obj.sourceUrl : "",
      urlStatus,
      date: typeof obj.date === "string" ? obj.date : nowIso.slice(0, 10),
    };
  });

  const rawDefects = Array.isArray(report.defectsIdentified)
    ? report.defectsIdentified
    : [];
  const defectsIdentified = rawDefects.map((item) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const sev = obj.severity;
    return {
      term: typeof obj.term === "string" ? obj.term : "Evidentiary Defect",
      severity: (sev === "Critical" || sev === "Material" || sev === "Minor"
        ? sev
        : "Material") as "Critical" | "Material" | "Minor",
      explanation: typeof obj.explanation === "string" ? obj.explanation : "",
    };
  });

  const rawMatn = (report.matnAnalysis ?? {}) as Record<string, unknown>;
  const rawJournalistic =
    typeof report.journalisticVerdict === "object" && report.journalisticVerdict !== null
      ? (report.journalisticVerdict as Record<string, unknown>)
      : null;
  const rawProvenance =
    typeof report.provenanceAssessment === "object" && report.provenanceAssessment !== null
      ? (report.provenanceAssessment as Record<string, unknown>)
      : null;
  const rawUrlValidation =
    typeof report.urlValidation === "object" && report.urlValidation !== null
      ? (report.urlValidation as Record<string, unknown>)
      : null;
  const rawBreakdown = Array.isArray(report.claimBreakdown)
    ? report.claimBreakdown
    : undefined;

  const claimBreakdown = rawBreakdown
    ?.map((item, idx) => {
      if (typeof item !== "object" || item === null) return null;
      const obj = item as Record<string, unknown>;
      const ratingRaw = obj.rating;
      const rating: JournalisticRating =
        ratingRaw === "true" ||
        ratingRaw === "mostly_true" ||
        ratingRaw === "mixed" ||
        ratingRaw === "unverified" ||
        ratingRaw === "mostly_false" ||
        ratingRaw === "false"
          ? ratingRaw
          : "unverified";
      const verifiedUrls = Array.isArray(obj.verifiedUrls)
        ? obj.verifiedUrls
            .filter(
              (u): u is { url: string; origin: "verified_citation" | "user_provided" } =>
                typeof u === "object" &&
                u !== null &&
                typeof (u as Record<string, unknown>).url === "string" &&
                ((u as Record<string, unknown>).origin === "verified_citation" ||
                  (u as Record<string, unknown>).origin === "user_provided")
            )
        : [];
      return {
        id: typeof obj.id === "string" && obj.id ? obj.id : `prop-${idx + 1}`,
        proposition: typeof obj.proposition === "string" ? obj.proposition : claim,
        rating,
        ratingLabel:
          typeof obj.ratingLabel === "string" ? obj.ratingLabel : "Unverified",
        evidenceSummary:
          typeof obj.evidenceSummary === "string" ? obj.evidenceSummary : "",
        supportingSources: Array.isArray(obj.supportingSources)
          ? obj.supportingSources.filter((s): s is string => typeof s === "string")
          : [],
        verifiedUrls,
        statusNote: typeof obj.statusNote === "string" ? obj.statusNote : undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const confidenceScore = clampScore(report.confidenceScore);

  const effectiveClaimText =
    claim.trim() ||
    (apiPayload.extractedEvidence?.urlExtractions?.find((u) => u.title)?.title
      ? `Article submitted: ${apiPayload.extractedEvidence.urlExtractions.find((u) => u.title)?.title}`
      : sourceUrl
      ? `URL submitted: ${sourceUrl}`
      : submissionMeta?.attachments?.length
      ? `Media evidence submitted: ${submissionMeta.attachments.map((a) => a.name).join(", ")}`
      : "Submitted evidence case");

  const resolvedUrls =
    Array.isArray(apiPayload.submittedUrls) && apiPayload.submittedUrls.length > 0
      ? apiPayload.submittedUrls
      : submissionMeta?.submittedUrls ?? (sourceUrl ? [sourceUrl] : undefined);

  return {
    id: `dossier-${Date.now()}`,
    accessionNumber,
    submittedAt: nowIso,
    claimText: effectiveClaimText,
    submittedSourceUrl: sourceUrl || resolvedUrls?.[0] || undefined,
    submittedUrls: resolvedUrls,
    detectedInputType: apiPayload.detectedInputType ?? submissionMeta?.detectedInputType,
    submittedAttachments:
      submissionMeta?.attachments && submissionMeta.attachments.length > 0
        ? submissionMeta.attachments
        : undefined,
    extractedEvidence: apiPayload.extractedEvidence,
    headline:
      typeof report.headline === "string" && report.headline.trim()
        ? report.headline.trim()
        : "Preliminary Verification Dossier",
    category:
      typeof report.category === "string" && report.category.trim()
        ? report.category.trim()
        : "Public Policy",
    verdictGrade: grade,
    verdictLabel: verdictMeta.fullLabel,
    confidenceScore,
    journalisticVerdict: rawJournalistic
      ? {
          rating:
            rawJournalistic.rating === "true" ||
            rawJournalistic.rating === "mostly_true" ||
            rawJournalistic.rating === "mixed" ||
            rawJournalistic.rating === "unverified" ||
            rawJournalistic.rating === "mostly_false" ||
            rawJournalistic.rating === "false"
              ? rawJournalistic.rating
              : "unverified",
          label:
            typeof rawJournalistic.label === "string"
              ? rawJournalistic.label
              : "Unverified / Insufficient Evidence",
          rationale:
            typeof rawJournalistic.rationale === "string"
              ? rawJournalistic.rationale
              : "",
        }
      : undefined,
    provenanceAssessment: rawProvenance
      ? {
          grade: normalizeVerdictGrade(rawProvenance.grade ?? grade),
          label:
            typeof rawProvenance.label === "string"
              ? rawProvenance.label
              : verdictMeta.fullLabel,
          chainCompleteness:
            rawProvenance.chainCompleteness === "complete" ||
            rawProvenance.chainCompleteness === "partial" ||
            rawProvenance.chainCompleteness === "incomplete"
              ? rawProvenance.chainCompleteness
              : "partial",
          rationale:
            typeof rawProvenance.rationale === "string"
              ? rawProvenance.rationale
              : "",
        }
      : undefined,
    claimBreakdown,
    urlValidation: rawUrlValidation
      ? {
          verifiedCitationUrls:
            typeof rawUrlValidation.verifiedCitationUrls === "number"
              ? rawUrlValidation.verifiedCitationUrls
              : 0,
          userProvidedUrls:
            typeof rawUrlValidation.userProvidedUrls === "number"
              ? rawUrlValidation.userProvidedUrls
              : 0,
          unverifiedUrlsRemoved:
            typeof rawUrlValidation.unverifiedUrlsRemoved === "number"
              ? rawUrlValidation.unverifiedUrlsRemoved
              : 0,
          removedUrlsSample: Array.isArray(rawUrlValidation.removedUrlsSample)
            ? rawUrlValidation.removedUrlsSample.filter(
                (u): u is string => typeof u === "string"
              )
            : [],
        }
      : undefined,
    executiveSummary:
      typeof report.executiveSummary === "string"
        ? report.executiveSummary
        : "Preliminary chain-of-transmission analysis complete; queued for human editorial review.",
    matnAnalysis: {
      coreAssertion:
        typeof rawMatn.coreAssertion === "string" ? rawMatn.coreAssertion : claim,
      verifiedRecord:
        typeof rawMatn.verifiedRecord === "string"
          ? rawMatn.verifiedRecord
          : "See grounded evidence and primary citations below.",
      textualDistortions: Array.isArray(rawMatn.textualDistortions)
        ? rawMatn.textualDistortions.filter((d): d is string => typeof d === "string")
        : [],
      contextNotes:
        typeof rawMatn.contextNotes === "string" ? rawMatn.contextNotes : "",
    },
    isnadChain,
    sourceAssessments,
    evidenceCrossChecks,
    defectsIdentified,
    humanReviewQuestions: Array.isArray(report.humanReviewQuestions)
      ? report.humanReviewQuestions.filter((q): q is string => typeof q === "string")
      : [
          "Verify primary origin record directly prior to certifying publication.",
          "Confirm whether any independent counter-evidence emerged after initial indexing.",
        ],
    groundedCitations: Array.isArray(apiPayload.groundedCitations)
      ? apiPayload.groundedCitations
      : [],
    humanReview: {
      status: "pending_review",
      assignedEditor: "Dr. Nadia Al-Mansoor",
      editorTitle: "Senior Verification Editor",
      editorPortrait: EDITORIAL_IMAGES.reviewerNadia,
      originalAiVerdict: grade,
      checklist: {
        primarySourceInspected: false,
        chainGapsConfirmed: false,
        sourceIndependenceAudited: false,
        verbatimQuotesVerified: false,
      },
    },
    auditTrail: [
      {
        id: `audit-${Date.now()}`,
        timestamp: nowIso,
        actor: "ESANAD Verification Engine",
        actorRole: "AI-Generated Preliminary Assessment",
        action: "Initial Claim Decomposition & Provenance Trace",
        rationale: `Evaluated ${claimBreakdown?.length ?? 1} proposition(s), ${isnadChain.length} documented lineage node(s), and ${sourceAssessments.length} source(s). Preliminary provenance grade: ${verdictMeta.fullLabel} (${confidenceScore}%). Pending human editorial sign-off.`,
        verdictAtStep: grade,
      },
    ],
  };
}

export function App() {
  const { language, t } = useLanguage();
  const [dossiers, setDossiers] = useState<VerificationDossier[]>(loadInitialDossiers);
  const [activeView, setActiveView] = useState<AppView>("verify");
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStageIndex, setVerificationStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dossiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [dossiers]);

  // Smooth stage progression while live verification request is in flight
  useEffect(() => {
    if (!isVerifying) {
      setVerificationStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVerificationStageIndex((prev) => (prev < 3 ? prev + 1 : 3));
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isVerifying]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    setSelectedDossierId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartNewVerification = () => {
    setActiveView("verify");
    setSelectedDossierId(null);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectDossier = (dossierId: string) => {
    setSelectedDossierId(dossierId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitClaim = async (payload: UnifiedVerificationSubmission) => {
    setIsVerifying(true);
    setVerificationStageIndex(0);
    setErrorMessage(null);

    const requestBody = {
      claim: payload.claim,
      sourceUrl: payload.sourceUrl,
      sourceUrls: payload.sourceUrls,
      domain: payload.domain,
      language,
      detectedInputType: payload.detectedInputType,
      attachments: payload.attachments.map((att) => ({
        id: att.id,
        name: att.name,
        kind: att.kind,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        width: att.width,
        height: att.height,
        durationSec: att.durationSec,
        frameDataUrls: att.frameDataUrls,
        audioBase64: att.audioBase64,
        audioFormat: att.audioFormat,
        clientNote: att.clientNote,
      })),
    };

    const lightweightAttachmentMeta: SubmittedAttachmentMeta[] = payload.attachments.map(
      (att) => ({
        id: att.id,
        name: att.name,
        kind: att.kind,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        width: att.width,
        height: att.height,
        durationSec: att.durationSec,
        frameCount: att.frameCount,
        previewDataUrl: att.previewDataUrl,
      })
    );

    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error ||
            (response.status === 504
              ? "The verification request timed out. Please retry or shorten the submission."
              : response.status === 413
                ? "The uploaded media exceeds the server size limit. Please use smaller files or fewer attachments."
                : response.status === 404 || response.status === 405
                  ? "The verification API endpoint was not found on this deployment. Confirm the /api serverless functions are deployed and environment variables are set."
                  : `Live verification service returned an error (HTTP ${response.status}).`)
        );
      }
      if (!data) {
        throw new Error("The verification service returned an empty or invalid response.");
      }

      const newDossier = buildDossierFromApiResponse(
        payload.claim,
        payload.sourceUrl,
        data,
        dossiers,
        {
          detectedInputType: payload.detectedInputType,
          submittedUrls: payload.sourceUrls,
          attachments: lightweightAttachmentMeta,
        }
      );

      setDossiers((prev) => [newDossier, ...prev]);
      setSelectedDossierId(newDossier.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "An unexpected network error interrupted the verification."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSaveHumanReview = (payload: {
    dossierId: string;
    editorName: string;
    editorTitle: string;
    editorPortrait?: string;
    decision: ReviewStatus;
    newVerdictGrade: VerdictGrade;
    newJournalisticRating?: JournalisticRating;
    editorialNotes: string;
    checklist: HumanReviewRecord["checklist"];
  }) => {
    const nowIso = new Date().toISOString();
    setDossiers((prev) =>
      prev.map((d) => {
        if (d.id !== payload.dossierId) return d;
        const originalAi = d.humanReview.originalAiVerdict ?? d.verdictGrade;
        const currentJournalistic = deriveJournalisticVerdict(d);
        const originalJournalistic =
          d.humanReview.originalJournalisticRating ?? currentJournalistic.rating;
        const nextJournalisticRating =
          payload.newJournalisticRating ?? currentJournalistic.rating;
        const overridden =
          payload.newVerdictGrade !== originalAi ||
          nextJournalisticRating !== originalJournalistic;
        const newMeta = VERDICT_META[payload.newVerdictGrade];
        const newJournalisticMeta = JOURNALISTIC_RATING_META[nextJournalisticRating];
        const actionLabel =
          payload.decision === "certified"
            ? "Certified & Published"
            : payload.decision === "amended"
            ? `Amended Verdict (${newJournalisticMeta.shortLabel} / ${newMeta.arabicTerm})`
            : payload.decision === "in_peer_review"
            ? "Escalated to Secondary Peer Review"
            : "Updated Editorial Review Notes";

        return {
          ...d,
          verdictGrade: payload.newVerdictGrade,
          verdictLabel: newMeta.fullLabel,
          journalisticVerdict: {
            rating: nextJournalisticRating,
            label: newJournalisticMeta.label,
            rationale:
              nextJournalisticRating !== currentJournalistic.rating
                ? `Amended during human editorial review: ${payload.editorialNotes}`
                : currentJournalistic.rationale,
          },
          provenanceAssessment: d.provenanceAssessment
            ? {
                ...d.provenanceAssessment,
                grade: payload.newVerdictGrade,
                label: newMeta.fullLabel,
              }
            : undefined,
          humanReview: {
            ...d.humanReview,
            status: payload.decision,
            assignedEditor: payload.editorName,
            editorTitle: payload.editorTitle,
            editorPortrait: payload.editorPortrait ?? d.humanReview.editorPortrait,
            reviewedAt: nowIso,
            editorialNotes: payload.editorialNotes,
            verdictOverridden: overridden,
            originalAiVerdict: originalAi,
            originalJournalisticRating: originalJournalistic,
            checklist: payload.checklist,
          },
          auditTrail: [
            ...d.auditTrail,
            {
              id: `audit-${Date.now()}`,
              timestamp: nowIso,
              actor: payload.editorName,
              actorRole: payload.editorTitle,
              action: actionLabel,
              rationale: payload.editorialNotes,
              verdictAtStep: payload.newVerdictGrade,
            },
          ],
        };
      })
    );
  };

  const handleAppendEvidence = (
    dossierId: string,
    evidence: EvidenceCrossCheck,
    citations: Array<{ url: string; title?: string }>
  ) => {
    const nowIso = new Date().toISOString();
    setDossiers((prev) =>
      prev.map((d) => {
        if (d.id !== dossierId) return d;
        const existingUrls = new Set(d.groundedCitations.map((c) => c.url));
        const mergedCitations = [
          ...d.groundedCitations,
          ...citations.filter((c) => c.url && !existingUrls.has(c.url)),
        ];
        return {
          ...d,
          evidenceCrossChecks: [evidence, ...d.evidenceCrossChecks],
          groundedCitations: mergedCitations,
          auditTrail: [
            ...d.auditTrail,
            {
              id: `audit-ev-${Date.now()}`,
              timestamp: nowIso,
              actor: d.humanReview.assignedEditor,
              actorRole: "Targeted Evidence Cross-Check",
              action: `Added Evidence: ${evidence.title}`,
              rationale: evidence.detail,
              verdictAtStep: d.verdictGrade,
            },
          ],
        };
      })
    );
  };

  const selectedDossier = selectedDossierId
    ? dossiers.find((d) => d.id === selectedDossierId) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0F172A]">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onStartNewVerification={handleStartNewVerification}
      />

      <main className="flex-1">
        {selectedDossier ? (
          <DossierReportView
            key={selectedDossier.id}
            dossier={selectedDossier}
            backLabel={activeView === "review" ? t.dossier.backToReview : t.dossier.backToArchive}
            onBack={() => {
              setSelectedDossierId(null);
              if (activeView === "verify") {
                setActiveView("archive");
              }
            }}
            onSaveHumanReview={handleSaveHumanReview}
            onAppendEvidence={handleAppendEvidence}
          />
        ) : activeView === "verify" ? (
          <ClaimIntakeView
            dossiers={dossiers}
            isVerifying={isVerifying}
            verificationStageIndex={verificationStageIndex}
            errorMessage={errorMessage}
            onSubmitClaim={handleSubmitClaim}
            onSelectDossier={handleSelectDossier}
            onViewArchive={() => handleNavigate("archive")}
            onDismissError={() => setErrorMessage(null)}
          />
        ) : activeView === "archive" ? (
          <ArchiveView
            dossiers={dossiers}
            onSelectDossier={handleSelectDossier}
            onStartNewVerification={handleStartNewVerification}
          />
        ) : activeView === "review" ? (
          <HumanReviewDesk
            dossiers={dossiers}
            onSelectDossier={handleSelectDossier}
            onSaveHumanReview={handleSaveHumanReview}
          />
        ) : (
          <MethodologyView onStartNewVerification={handleStartNewVerification} />
        )}
      </main>

      <footer className="bg-[#0B1E59] text-white/80 mt-16 no-print">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#1436A0]" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-6 py-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-xs">
          <div className="space-y-2.5">
            <div className="inline-flex items-center bg-white rounded-md px-3 py-1.5 shadow-sm">
              <img
                src="/assets/aistudio/SAVE_20261223_082009_986421e3.png"
                alt="ESANAD Check"
                className="h-7 w-auto object-contain block"
              />
            </div>
            <p className="text-white/70">
              {t.footer.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-medium">
            <button
              type="button"
              onClick={() => handleNavigate("verify")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {t.nav.verify}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("archive")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {t.nav.archive}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("review")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {t.nav.review}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("methodology")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {t.nav.methodology}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
