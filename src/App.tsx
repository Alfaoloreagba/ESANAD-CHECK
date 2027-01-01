import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, LogIn, X } from "lucide-react";
import type {
  AppView,
  DetectedInputType,
  EvidenceCrossCheck,
  ExtractedEvidenceSummary,
  HumanReviewRecord,
  IsnadLink,
  JournalisticRating,
  PublicEditorProfile,
  ReviewStatus,
  SiteSettings,
  SourceAssessment,
  SubmittedAttachmentMeta,
  VerdictGrade,
  VerificationDossier,
} from "./types/esanad";
import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";
import { useAuth } from "./auth/AuthContext";
import {
  DEFAULT_SITE_SETTINGS,
  fetchPublicDossiersPage,
  fetchPublicEditors,
  fetchSiteSettings,
  fetchStaffDossiersPage,
  fetchUserOwnDossiers,
  saveDossierEvidenceUpdate,
  saveEditorialReviewUpdate,
  saveNewDossier,
} from "./lib/firestoreService";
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
import { AdminConsoleView } from "./components/AdminConsoleView";
import { AuthModal } from "./components/AuthModal";
import { PolicyPageView } from "./components/PolicyPageView";
import {
  OfflineIndicator,
  PWAInstallBanner,
  PWAInstallButton,
} from "./components/PWAInstallControl";
import { useLanguage } from "./i18n/LanguageContext";
import { SECONDARY_LABELS } from "./i18n/secondaryLabels";

function normalizeVerdictGrade(raw: unknown): VerdictGrade {
  if (raw === "sahih" || raw === "hasan" || raw === "daif" || raw === "mawdu") {
    return raw;
  }
  return "daif";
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
  }, 0);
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
          : "Undocumented Origin",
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
  const rawEducationContext =
    typeof report.educationContext === "object" && report.educationContext !== null
      ? (report.educationContext as Record<string, unknown>)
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
        : "Preliminary Fact-Check Report",
    category:
      typeof report.category === "string" && report.category.trim()
        ? report.category.trim()
        : "Admissions & Exams",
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
              : "Insufficient Evidence",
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
    educationContext: rawEducationContext
      ? {
          academicSession:
            typeof rawEducationContext.academicSession === "string"
              ? rawEducationContext.academicSession
              : undefined,
          officialPortalUrl:
            typeof rawEducationContext.officialPortalUrl === "string"
              ? rawEducationContext.officialPortalUrl
              : undefined,
          scamRiskLevel:
            rawEducationContext.scamRiskLevel === "high" ||
            rawEducationContext.scamRiskLevel === "moderate" ||
            rawEducationContext.scamRiskLevel === "low" ||
            rawEducationContext.scamRiskLevel === "none"
              ? rawEducationContext.scamRiskLevel
              : "none",
          redFlags: Array.isArray(rawEducationContext.redFlags)
            ? rawEducationContext.redFlags.filter((f): f is string => typeof f === "string")
            : [],
          studentSafetyAdvice:
            typeof rawEducationContext.studentSafetyAdvice === "string"
              ? rawEducationContext.studentSafetyAdvice
              : undefined,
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
      assignedEditor: "Unassigned",
      editorTitle: "Awaiting Editor Assignment",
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
        action: "Initial Claim Check & Source Trace",
        rationale: (() => {
          const propCount = claimBreakdown?.length ?? 1;
          return `Checked ${propCount} ${propCount === 1 ? "point" : "points"}, ${isnadChain.length} ${isnadChain.length === 1 ? "transmission link" : "transmission links"}, and ${sourceAssessments.length} ${sourceAssessments.length === 1 ? "source" : "sources"}. Preliminary grade: ${verdictMeta.fullLabel} (${confidenceScore}%). Pending human review.`;
        })(),
        verdictAtStep: grade,
      },
    ],
  };
}

const VALID_VIEWS: readonly AppView[] = [
  "verify",
  "archive",
  "review",
  "methodology",
  "admin",
  "privacy",
  "terms",
  "corrections",
  "transparency",
];

function readInitialRoute(): { view: AppView; dossierParam: string | null } {
  if (typeof window === "undefined") {
    return { view: "verify", dossierParam: null };
  }
  const reportMatch = window.location.pathname.match(/^\/report\/([a-zA-Z0-9_-]{3,40})\/?$/);
  if (reportMatch?.[1]) {
    return { view: "verify", dossierParam: reportMatch[1] };
  }
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get("view") as AppView | null;
  const view: AppView = rawView && VALID_VIEWS.includes(rawView) ? rawView : "verify";
  const dossierParam = params.get("dossier")?.trim() || null;
  return { view, dossierParam };
}

function buildRouteUrl(view: AppView, dossierKey?: string | null): string {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams();
  if (view !== "verify") {
    params.set("view", view);
  }
  if (dossierKey) {
    params.set("dossier", dossierKey);
  }
  const qs = params.toString();
  const basePath = window.location.pathname.startsWith("/report/") ? "/" : window.location.pathname;
  return `${basePath}${qs ? `?${qs}` : ""}${window.location.hash}`;
}

export function App() {
  const { language, t } = useLanguage();
  const secondary = SECONDARY_LABELS[language];
  const {
    user,
    profile,
    authReady,
    isVerified,
    isEditorialStaff,
    resendVerificationEmail,
    refreshAuthUser,
  } = useAuth();
  const initialRoute = React.useMemo(() => readInitialRoute(), []);
  const [verifyActionBusy, setVerifyActionBusy] = useState(false);
  const [dossiers, setDossiers] = useState<VerificationDossier[]>([]);
  const [editors, setEditors] = useState<PublicEditorProfile[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [dataLoading, setDataLoading] = useState(true);
  const [dossierCursor, setDossierCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreDossiers, setHasMoreDossiers] = useState(false);
  const [loadingMoreDossiers, setLoadingMoreDossiers] = useState(false);
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [pendingDossierParam, setPendingDossierParam] = useState<string | null>(
    initialRoute.dossierParam
  );
  const [dossierOriginView, setDossierOriginView] = useState<AppView>(initialRoute.view);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStageIndex, setVerificationStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{
    kind: "info" | "success" | "warn";
    message: string;
    showSignIn?: boolean;
  } | null>(null);

  const loadLiveData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [settingsResult, editorsResult] = await Promise.allSettled([
        fetchSiteSettings(),
        fetchPublicEditors(),
      ]);

      if (settingsResult.status === "fulfilled") {
        setSiteSettings(settingsResult.value);
      }
      if (editorsResult.status === "fulfilled") {
        setEditors(editorsResult.value);
      }

      if (isEditorialStaff) {
        const page = await fetchStaffDossiersPage(50);
        setDossiers(page.items);
        setDossierCursor(page.lastDoc);
        setHasMoreDossiers(page.hasMore);
      } else {
        const page = await fetchPublicDossiersPage(36);
        setDossierCursor(page.lastDoc);
        setHasMoreDossiers(page.hasMore);
        if (user && isVerified) {
          const ownList = await fetchUserOwnDossiers(user.uid).catch(() => [] as VerificationDossier[]);
          const mergedMap = new Map<string, VerificationDossier>();
          for (const item of [...ownList, ...page.items]) {
            mergedMap.set(item.id, item);
          }
          const merged = Array.from(mergedMap.values()).sort((a, b) =>
            (b.submittedAt || "").localeCompare(a.submittedAt || "")
          );
          setDossiers(merged);
        } else {
          setDossiers(page.items);
        }
      }
    } catch {
      // Leave current state intact on transient read error
    } finally {
      setDataLoading(false);
    }
  }, [user, isVerified, isEditorialStaff]);

  const handleLoadMoreDossiers = useCallback(async () => {
    if (!hasMoreDossiers || loadingMoreDossiers || !dossierCursor) return;
    setLoadingMoreDossiers(true);
    try {
      const page = isEditorialStaff
        ? await fetchStaffDossiersPage(50, dossierCursor)
        : await fetchPublicDossiersPage(36, dossierCursor);
      setDossierCursor(page.lastDoc);
      setHasMoreDossiers(page.hasMore);
      setDossiers((prev) => {
        const mergedMap = new Map<string, VerificationDossier>();
        for (const item of [...prev, ...page.items]) {
          mergedMap.set(item.id, item);
        }
        return Array.from(mergedMap.values()).sort((a, b) =>
          (b.submittedAt || "").localeCompare(a.submittedAt || "")
        );
      });
    } catch {
      setSyncNotice({
        kind: "warn",
        message: "Could not load older reports right now. Please try again.",
      });
    } finally {
      setLoadingMoreDossiers(false);
    }
  }, [hasMoreDossiers, loadingMoreDossiers, dossierCursor, isEditorialStaff]);

  useEffect(() => {
    if (!authReady) return;
    void loadLiveData();
  }, [authReady, loadLiveData]);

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

  // Resolve deep-linked ?dossier=... parameter once live dossiers load
  useEffect(() => {
    if (!pendingDossierParam || dataLoading) return;
    const match = dossiers.find(
      (d) => d.id === pendingDossierParam || d.accessionNumber === pendingDossierParam
    );
    if (match) {
      setSelectedDossierId(match.id);
    } else if (dossiers.length > 0) {
      setSyncNotice({
        kind: "warn",
        message: `Report "${pendingDossierParam}" was not found or is not publicly visible.`,
      });
    }
    setPendingDossierParam(null);
  }, [pendingDossierParam, dataLoading, dossiers]);

  // Keep React state synced with browser Back / Forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const next = readInitialRoute();
      setActiveView(next.view);
      setDossierOriginView(next.view);
      if (next.dossierParam) {
        const match = dossiers.find(
          (d) => d.id === next.dossierParam || d.accessionNumber === next.dossierParam
        );
        if (match) {
          setSelectedDossierId(match.id);
          setPendingDossierParam(null);
        } else {
          setSelectedDossierId(null);
          setPendingDossierParam(next.dossierParam);
        }
      } else {
        setSelectedDossierId(null);
        setPendingDossierParam(null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [dossiers]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    setSelectedDossierId(null);
    setPendingDossierParam(null);
    setDossierOriginView(view);
    window.history.pushState({ view }, "", buildRouteUrl(view));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartNewVerification = () => {
    setActiveView("verify");
    setSelectedDossierId(null);
    setPendingDossierParam(null);
    setDossierOriginView("verify");
    setErrorMessage(null);
    window.history.pushState({ view: "verify" }, "", buildRouteUrl("verify"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectDossier = (dossierId: string) => {
    const target = dossiers.find((d) => d.id === dossierId);
    const key = target?.accessionNumber || dossierId;
    setDossierOriginView(activeView);
    setSelectedDossierId(dossierId);
    setPendingDossierParam(null);
    window.history.pushState(
      { view: activeView, dossier: key },
      "",
      buildRouteUrl(activeView, key)
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitClaim = async (payload: UnifiedVerificationSubmission) => {
    setIsVerifying(true);
    setVerificationStageIndex(0);
    setErrorMessage(null);

    let effectiveClaim = payload.claim;
    const allImageFrames = payload.attachments.flatMap((att) => att.frameDataUrls || []);
    const strippedClaimLength = payload.claim
      .replace(/https?:\/\/[^\s<>"')\]}]+/gi, "")
      .trim().length;

    if (strippedClaimLength < 15 && allImageFrames.length > 0) {
      const { extractTextFromImageFrames } = await import("./utils/ocr");
      const ocrText = await extractTextFromImageFrames(allImageFrames);
      if (ocrText.length >= 4) {
        effectiveClaim = payload.claim.trim()
          ? `${payload.claim.trim()}\n\n[Extracted from image]\n${ocrText}`
          : `[Extracted from image]\n${ocrText}`;
      }
    }

    const requestBody = {
      claim: effectiveClaim,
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
        effectiveClaim,
        payload.sourceUrl,
        data,
        dossiers,
        {
          detectedInputType: payload.detectedInputType,
          submittedUrls: payload.sourceUrls,
          attachments: lightweightAttachmentMeta,
        }
      );

      const targetVisibility: "public" | "hidden" =
        siteSettings.requireHumanApprovalForPublic ? "hidden" : "public";
      const enrichedDossier: VerificationDossier = {
        ...newDossier,
        submittedByUid: user?.uid ?? "",
        visibility: targetVisibility,
        featured: false,
        reviewStatus: "pending_review",
      };

      setDossiers((prev) => [enrichedDossier, ...prev]);
      setDossierOriginView("verify");
      setSelectedDossierId(enrichedDossier.id);
      window.history.pushState(
        { view: "verify", dossier: enrichedDossier.accessionNumber },
        "",
        buildRouteUrl("verify", enrichedDossier.accessionNumber)
      );
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (user && isVerified) {
        try {
          await saveNewDossier(enrichedDossier, user.uid, targetVisibility);
          setSyncNotice({
            kind: "success",
            message:
              targetVisibility === "hidden"
                ? "Report saved to the review queue. An editor will publish it after sign-off."
                : "Report saved to the live ESANAD archive.",
          });
        } catch {
          setSyncNotice({
            kind: "warn",
            message:
              "Report generated below, but saving to the live database failed. Check your connection or submissions setting.",
          });
        }
      } else {
        setSyncNotice({
          kind: "info",
          showSignIn: true,
          message: user
            ? "Verify your email address to save new reports to the shared archive."
            : "Report generated below for this session. Sign in with Google or email to save reports to the shared archive.",
        });
      }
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
    const target = dossiers.find((d) => d.id === payload.dossierId);
    if (!target || !user || !isEditorialStaff) {
      setAuthModalOpen(true);
      return;
    }

    const originalAi = target.humanReview.originalAiVerdict ?? target.verdictGrade;
    const currentJournalistic = deriveJournalisticVerdict(target);
    const originalJournalistic =
      target.humanReview.originalJournalisticRating ?? currentJournalistic.rating;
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
            : "Updated Editorial Note";

    const updatedDossier: VerificationDossier = {
      ...target,
      verdictGrade: payload.newVerdictGrade,
      verdictLabel: newMeta.fullLabel,
      reviewStatus: payload.decision,
      journalisticVerdict: {
        rating: nextJournalisticRating,
        label: newJournalisticMeta.label,
        rationale:
          nextJournalisticRating !== currentJournalistic.rating
            ? `Amended during human editorial review: ${payload.editorialNotes}`
            : currentJournalistic.rationale,
      },
      provenanceAssessment: target.provenanceAssessment
        ? {
            ...target.provenanceAssessment,
            grade: payload.newVerdictGrade,
            label: newMeta.fullLabel,
          }
        : undefined,
      humanReview: {
        ...target.humanReview,
        status: payload.decision,
        assignedEditor: payload.editorName,
        editorTitle: payload.editorTitle,
        editorPortrait: payload.editorPortrait ?? target.humanReview.editorPortrait,
        reviewedAt: nowIso,
        editorialNotes: payload.editorialNotes,
        verdictOverridden: overridden,
        originalAiVerdict: originalAi,
        originalJournalisticRating: originalJournalistic,
        checklist: payload.checklist,
      },
      auditTrail: [
        ...target.auditTrail,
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

    setDossiers((prev) => prev.map((d) => (d.id === target.id ? updatedDossier : d)));

    void saveEditorialReviewUpdate(
      updatedDossier,
      user.uid,
      profile?.displayName || payload.editorName
    ).then(() => {
      setSyncNotice({
        kind: "success",
        message: `Review saved for ${target.accessionNumber}.`,
      });
    }).catch(() => {
      setSyncNotice({
        kind: "warn",
        message: `Could not persist review update for ${target.accessionNumber}.`,
      });
    });
  };

  const handleAppendEvidence = (
    dossierId: string,
    evidence: EvidenceCrossCheck,
    citations: Array<{ url: string; title?: string }>
  ) => {
    const nowIso = new Date().toISOString();
    const target = dossiers.find((d) => d.id === dossierId);
    if (!target) return;

    const existingUrls = new Set(target.groundedCitations.map((c) => c.url));
    const mergedCitations = [
      ...target.groundedCitations,
      ...citations.filter((c) => c.url && !existingUrls.has(c.url)),
    ];
    const updatedDossier: VerificationDossier = {
      ...target,
      evidenceCrossChecks: [evidence, ...target.evidenceCrossChecks],
      groundedCitations: mergedCitations,
      auditTrail: [
        ...target.auditTrail,
        {
          id: `audit-ev-${Date.now()}`,
          timestamp: nowIso,
          actor: profile?.displayName || user?.displayName || target.humanReview.assignedEditor,
          actorRole: "Targeted Evidence Cross-Check",
          action: `Added Evidence: ${evidence.title}`,
          rationale: evidence.detail,
          verdictAtStep: target.verdictGrade,
        },
      ],
    };

    setDossiers((prev) => prev.map((d) => (d.id === dossierId ? updatedDossier : d)));

    const isOwner = Boolean(user && target.submittedByUid && target.submittedByUid === user.uid);
    if (user && isVerified && (isEditorialStaff || isOwner)) {
      void saveDossierEvidenceUpdate(updatedDossier, isEditorialStaff).catch(() => {
        setSyncNotice({
          kind: "warn",
          message: "Evidence attached locally, but syncing to Firestore failed.",
        });
      });
    }
  };

  const selectedDossier = selectedDossierId
    ? dossiers.find((d) => d.id === selectedDossierId) ?? null
    : null;

  // Keep browser tab title synced with the active screen or dossier
  useEffect(() => {
    if (selectedDossier) {
      document.title = `${selectedDossier.accessionNumber}: ${selectedDossier.headline} — ESANAD Check`;
      return;
    }
    const labels: Record<AppView, string> = {
      verify: "Verify Claim",
      archive: "Public Archive",
      review: "Human Review Desk",
      methodology: "Methodology",
      admin: isEditorialStaff ? "Admin Console" : "My Account",
      privacy: "Privacy Policy",
      terms: "Terms of Use",
      corrections: "Corrections & Contact",
      transparency: "Transparency & Funding",
    };
    document.title = `${labels[activeView]} — ESANAD Check`;
  }, [activeView, selectedDossier, isEditorialStaff]);

  const dossierBackLabel =
    dossierOriginView === "review"
      ? t.dossier.backToReview
      : dossierOriginView === "admin"
        ? isEditorialStaff
          ? "Back to Admin Console"
          : "Back to My Account"
        : dossierOriginView === "verify"
          ? `Back to ${t.nav.verify}`
          : t.dossier.backToArchive;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0F172A]">
      {/* Live Site Announcement Banner controlled from Admin Console */}
      {siteSettings.announcementEnabled && siteSettings.announcementText.trim() && (
        <div
          role="status"
          className={`px-4 py-2 text-center text-xs font-medium no-print ${
            siteSettings.announcementType === "warning"
              ? "bg-[#FEF3C7] text-[#92400E] border-b border-[#F59E0B]/30"
              : "bg-[#1436A0] text-white"
          }`}
        >
          {siteSettings.announcementText}
        </div>
      )}

      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onStartNewVerification={handleStartNewVerification}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {user && !isVerified && activeView !== "admin" && (
        <div className="bg-[#FFFBEB] border-b border-[#F59E0B]/35 px-4 py-2 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]">
            <span>
              Please verify your email (<strong className="text-[#78350F]">{user.email}</strong>) to save reports to the shared archive.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verifyActionBusy}
                onClick={async () => {
                  setVerifyActionBusy(true);
                  try {
                    const verified = await refreshAuthUser();
                    setSyncNotice({
                      kind: verified ? "success" : "info",
                      message: verified
                        ? "Email verified! Your account is now fully active."
                        : "Still unverified. Click the link sent to your email inbox, then try again.",
                    });
                  } catch {
                    setSyncNotice({
                      kind: "warn",
                      message: "Could not refresh verification status right now.",
                    });
                  } finally {
                    setVerifyActionBusy(false);
                  }
                }}
                className="min-h-[36px] px-3 py-1.5 rounded bg-[#D97706] text-white font-semibold hover:bg-[#B45309] disabled:opacity-60"
              >
                I&apos;ve Verified
              </button>
              <button
                type="button"
                disabled={verifyActionBusy}
                onClick={async () => {
                  setVerifyActionBusy(true);
                  try {
                    await resendVerificationEmail();
                    setSyncNotice({
                      kind: "success",
                      message: "Verification email resent. Check your inbox and spam folder.",
                    });
                  } catch {
                    setSyncNotice({
                      kind: "warn",
                      message: "Please wait a moment before requesting another verification email.",
                    });
                  } finally {
                    setVerifyActionBusy(false);
                  }
                }}
                className="min-h-[36px] px-3 py-1.5 rounded border border-[#D97706]/40 text-[#92400E] font-semibold hover:bg-[#FEF3C7] disabled:opacity-60"
              >
                Resend Link
              </button>
            </div>
          </div>
        </div>
      )}

      {syncNotice && (
        <div className="max-w-7xl w-full mx-auto px-6 pt-4 no-print">
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg border text-xs ${
              syncNotice.kind === "success"
                ? "bg-[#ECFDF5] border-[#0F6A3C]/25 text-[#0F6A3C]"
                : syncNotice.kind === "warn"
                  ? "bg-[#FEF3C7] border-[#D97706]/30 text-[#92400E]"
                  : "bg-[#EFF6FF] border-[#1436A0]/25 text-[#1436A0]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {syncNotice.kind === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : syncNotice.kind === "warn" ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <Info className="w-4 h-4 shrink-0" />
              )}
              <span>{syncNotice.message}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {syncNotice.showSignIn && !user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1436A0] text-white font-semibold hover:bg-[#0E287A] transition-colors"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Sign In</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                aria-label="Dismiss notice"
                className="p-1.5 rounded hover:bg-black/5 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {selectedDossier ? (
          <DossierReportView
            key={selectedDossier.id}
            dossier={selectedDossier}
            backLabel={dossierBackLabel}
            canReview={isEditorialStaff}
            onRequireAuth={() => setAuthModalOpen(true)}
            onBack={() => {
              setSelectedDossierId(null);
              setActiveView(dossierOriginView);
              window.history.pushState(
                { view: dossierOriginView },
                "",
                buildRouteUrl(dossierOriginView)
              );
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSaveHumanReview={handleSaveHumanReview}
            onAppendEvidence={handleAppendEvidence}
          />
        ) : activeView === "verify" ? (
          <ClaimIntakeView
            dossiers={dossiers}
            isLoading={dataLoading}
            siteSettings={siteSettings}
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
            isLoading={dataLoading}
            hasMoreServer={hasMoreDossiers}
            isLoadingMore={loadingMoreDossiers}
            onLoadMoreServer={handleLoadMoreDossiers}
            onSelectDossier={handleSelectDossier}
            onStartNewVerification={handleStartNewVerification}
          />
        ) : activeView === "review" ? (
          <HumanReviewDesk
            dossiers={dossiers}
            editors={editors}
            isLoading={dataLoading}
            onSelectDossier={handleSelectDossier}
            onSaveHumanReview={handleSaveHumanReview}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenAdmin={() => handleNavigate("admin")}
          />
        ) : activeView === "admin" ? (
          <AdminConsoleView
            dossiers={dossiers}
            siteSettings={siteSettings}
            hasMoreDossiers={hasMoreDossiers}
            loadingMoreDossiers={loadingMoreDossiers}
            onLoadMoreDossiers={handleLoadMoreDossiers}
            onRefreshData={loadLiveData}
            onSelectDossier={handleSelectDossier}
            onSiteSettingsSaved={(next) => setSiteSettings(next)}
          />
        ) : activeView === "privacy" ||
          activeView === "terms" ||
          activeView === "corrections" ||
          activeView === "transparency" ? (
          <PolicyPageView
            kind={activeView}
            contactEmail={siteSettings.editorialContactEmail}
            whatsappTipLine={siteSettings.whatsappTipLine}
            onBack={() => handleNavigate("verify")}
            onNavigate={handleNavigate}
          />
        ) : (
          <MethodologyView onStartNewVerification={handleStartNewVerification} />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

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
            <button
              type="button"
              onClick={() => (user ? handleNavigate("admin") : setAuthModalOpen(true))}
              className="hover:text-[#FB923C] transition-colors"
            >
              {isEditorialStaff
                ? secondary.footer.adminConsole
                : user
                  ? secondary.footer.myAccount
                  : secondary.footer.signIn}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("privacy")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {secondary.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("terms")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {secondary.footer.terms}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("corrections")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {secondary.footer.corrections}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("transparency")}
              className="hover:text-[#FB923C] transition-colors"
            >
              {secondary.footer.transparency}
            </button>
            <button
              type="button"
              onClick={() => {
                handleNavigate("methodology");
                window.setTimeout(() => {
                  document.getElementById("walkthrough")?.scrollIntoView({ behavior: "smooth" });
                }, 120);
              }}
              className="hover:text-[#FB923C] transition-colors"
            >
              Video Tour
            </button>
            <PWAInstallButton variant="footer" />
          </div>
        </div>
      </footer>
      <PWAInstallBanner />
      <OfflineIndicator />
    </div>
  );
}

export default App;
