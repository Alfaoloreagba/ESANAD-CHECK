import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Flag,
  GraduationCap,
  ImageDown,
  Info,
  Loader2,
  Printer,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type {
  EvidenceCrossCheck,
  HumanReviewRecord,
  IsnadLink,
  JournalisticRating,
  ReviewStatus,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";
import {
  CHAIN_COMPLETENESS_LABELS,
  computeCompositeCredibility,
  deriveJournalisticVerdict,
  deriveProvenanceAssessment,
  formatShortDate,
  formatTimestamp,
  isSafeHttpUrl,
  JOURNALISTIC_RATING_META,
  pluralize,
  REVIEW_STATUS_META,
  URL_STATUS_META,
  VERIFICATION_CHECKLIST_ITEMS,
  VERDICT_META,
} from "../utils/verdictMeta";
import { buildMarkdownReport, downloadTextFile } from "../utils/reportExport";
import { downloadVerdictCardPng, shareVerdictCardImage } from "../utils/verdictCard";
import { formatDuration, formatFileSize, INPUT_TYPE_LABELS } from "../utils/multimodal";
import { IsnadChainGraph } from "./IsnadChainGraph";
import { EditorialSignOffPanel } from "./EditorialSignOffPanel";
import { CorrectionRequestForm } from "./CorrectionRequestForm";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";
import { useAuth } from "../auth/AuthContext";

interface DossierReportViewProps {
  dossier: VerificationDossier;
  backLabel?: string;
  canReview?: boolean;
  onRequireAuth?: () => void;
  onBack: () => void;
  onSaveHumanReview: (payload: {
    dossierId: string;
    editorName: string;
    editorTitle: string;
    editorPortrait?: string;
    decision: ReviewStatus;
    newVerdictGrade: VerdictGrade;
    newJournalisticRating?: JournalisticRating;
    editorialNotes: string;
    checklist: HumanReviewRecord["checklist"];
  }) => void;
  onAppendEvidence: (
    dossierId: string,
    evidence: EvidenceCrossCheck,
    citations: Array<{ url: string; title?: string }>
  ) => void;
}

export const DossierReportView: React.FC<DossierReportViewProps> = ({
  dossier,
  backLabel,
  canReview = false,
  onRequireAuth,
  onBack,
  onSaveHumanReview,
  onAppendEvidence,
}) => {
  const { language, t } = useLanguage();
  const secondary = SECONDARY_LABELS[language];
  const { user } = useAuth();
  const resolvedBackLabel = backLabel ?? t.dossier.backToArchive;
  const [showSignOffForm, setShowSignOffForm] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [crossCheckQuery, setCrossCheckQuery] = useState("");
  const [isCrossChecking, setIsCrossChecking] = useState(false);
  const [investigatingLinkId, setInvestigatingLinkId] = useState<string | null>(null);
  const [crossCheckError, setCrossCheckError] = useState<string | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const [shareCardStatus, setShareCardStatus] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  const verdict = VERDICT_META[dossier.verdictGrade];
  const journalistic = deriveJournalisticVerdict(dossier);
  const journalisticMeta =
    JOURNALISTIC_RATING_META[journalistic.rating] ?? JOURNALISTIC_RATING_META.unverified;
  const provenance = deriveProvenanceAssessment(dossier);
  const reviewMeta = REVIEW_STATUS_META[dossier.humanReview.status];
  const isCertified = reviewMeta.isHumanCertified;

  const reportShareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/report/${encodeURIComponent(dossier.accessionNumber)}`
      : "";
  const shareSummaryText = `${dossier.headline} — ${journalistic.label} (${dossier.accessionNumber})${
    reportShareUrl ? ` ${reportShareUrl}` : ""
  }`;
  const shareTweetText = `${dossier.headline} — ${journalistic.label} (${dossier.accessionNumber})`;

  // Inject dynamic Schema.org ClaimReview JSON-LD for search engines & fact-check aggregators
  useEffect(() => {
    if (typeof document === "undefined") return;
    const scriptId = "esanad-claim-review-ld";
    document.getElementById(scriptId)?.remove();

    const ratingValueMap: Record<VerdictGrade, number> = {
      sahih: 5,
      hasan: 4,
      daif: 2,
      mawdu: 1,
    };

    const claimReview = {
      "@context": "https://schema.org",
      "@type": "ClaimReview",
      url: reportShareUrl || undefined,
      claimReviewed: dossier.claimText.slice(0, 500),
      author: {
        "@type": "Organization",
        name: "ESANAD Check",
        url: typeof window !== "undefined" ? window.location.origin : undefined,
      },
      datePublished: dossier.humanReview.reviewedAt || dossier.submittedAt,
      reviewRating: {
        "@type": "Rating",
        ratingValue: ratingValueMap[dossier.verdictGrade] ?? 2,
        bestRating: 5,
        worstRating: 1,
        alternateName: journalistic.label || verdict.fullLabel,
      },
      itemReviewed: {
        "@type": "Claim",
        datePublished: dossier.submittedAt,
        ...(isSafeHttpUrl(dossier.submittedSourceUrl) && dossier.submittedSourceUrl
          ? { appearance: dossier.submittedSourceUrl }
          : {}),
      },
    };

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = scriptId;
    script.textContent = JSON.stringify(claimReview).replace(/</g, "\\u003c");
    document.head.appendChild(script);

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [dossier, journalistic.label, reportShareUrl, verdict.fullLabel]);

  const runLiveCrossCheck = async (queryText: string, linkId?: string) => {
    if (!queryText.trim() || isCrossChecking) return;
    if (!user) {
      setCrossCheckError(secondary.report.signInToCrossCheck);
      onRequireAuth?.();
      return;
    }
    setIsCrossChecking(true);
    setInvestigatingLinkId(linkId ?? null);
    setCrossCheckError(null);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/crosscheck", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          claim: dossier.claimText,
          focusQuery: queryText.trim(),
          language,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401) {
          onRequireAuth?.();
        }
        throw new Error(
          data?.error ||
            (response.status === 504
              ? "The cross-check timed out. Please retry with a more focused query."
              : response.status === 404 || response.status === 405
                ? "The cross-check API endpoint was not found on this deployment. Confirm the /api serverless functions are deployed."
                : `Targeted cross-check request failed (HTTP ${response.status}).`)
        );
      }
      if (!data) {
        throw new Error("The cross-check service returned an empty or invalid response.");
      }

      const finding = data.finding ?? {};
      const firstSource = Array.isArray(finding.sources) ? finding.sources[0] : undefined;
      const firstCitation = Array.isArray(data.groundedCitations)
        ? data.groundedCitations[0]
        : undefined;

      const firstSourceRemoved = firstSource?.urlStatus === "unverified_removed";
      const resolvedUrl =
        isSafeHttpUrl(firstSource?.url)
          ? firstSource.url
          : !firstSourceRemoved && isSafeHttpUrl(firstCitation?.url)
          ? firstCitation.url
          : "";
      const resolvedUrlStatus = isSafeHttpUrl(firstSource?.url)
        ? firstSource.urlStatus ?? "verified_citation"
        : firstSourceRemoved
        ? "unverified_removed"
        : resolvedUrl
        ? "verified_citation"
        : "none";

      const newEvidence: EvidenceCrossCheck = {
        id: `ev-human-${Date.now()}`,
        kind:
          finding.kind === "corroboration" ||
          finding.kind === "contradiction" ||
          finding.kind === "context"
            ? finding.kind
            : "context",
        title:
          typeof finding.findingTitle === "string" && finding.findingTitle.trim()
            ? finding.findingTitle.trim()
            : `Targeted Cross-Check: ${queryText.slice(0, 60)}`,
        detail: [
          typeof finding.summary === "string" ? finding.summary.trim() : "",
          typeof finding.recommendedImpact === "string"
            ? `Impact: ${finding.recommendedImpact.trim()}`
            : "",
        ]
          .filter(Boolean)
          .join(" "),
        sourceName: firstSource?.name || firstCitation?.title || "Live Web Verification",
        sourceUrl: resolvedUrl,
        urlStatus: resolvedUrlStatus,
        date: firstSource?.date || new Date().toISOString().slice(0, 10),
        addedByHuman: true,
      };

      onAppendEvidence(dossier.id, newEvidence, data.groundedCitations ?? []);
      setCrossCheckQuery("");
    } catch (err: unknown) {
      setCrossCheckError(
        err instanceof Error ? err.message : "Unable to complete live cross-check."
      );
    } finally {
      setIsCrossChecking(false);
      setInvestigatingLinkId(null);
    }
  };

  const handleInvestigateLink = (link: IsnadLink) => {
    const prompt = `Verify transmission node "${link.transmitter}" (${link.stage}, ${link.date}) regarding this claim: confirm whether retrieved primary sources support or refute this link without assuming missing intermediaries.`;
    runLiveCrossCheck(prompt, link.id);
  };

  const handleCopySummary = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}?dossier=${encodeURIComponent(dossier.accessionNumber)}`
        : "";
    const summaryText = `${dossier.accessionNumber} | Journalistic Verdict: ${journalistic.label} | Isnad Provenance: ${provenance.label} (${dossier.confidenceScore}%)\nStatus: ${reviewMeta.label}\n${dossier.headline}\n\nSummary: ${dossier.executiveSummary}${shareUrl ? `\nLink: ${shareUrl}` : ""}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      try {
        const helper = document.createElement("textarea");
        helper.value = summaryText;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(helper);
        if (ok) {
          setCopiedSummary(true);
          setTimeout(() => setCopiedSummary(false), 2000);
        }
      } catch {
        // Ignore if clipboard is completely disallowed
      }
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(dossier);
    downloadTextFile(
      `${dossier.accessionNumber.toLowerCase()}-verification-dossier.md`,
      md,
      "text/markdown;charset=utf-8"
    );
  };

  const handleDownloadVerdictCard = async () => {
    if (downloadingCard) return;
    setDownloadingCard(true);
    setCardError(null);
    try {
      await downloadVerdictCardPng(dossier);
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : "Could not generate the verdict card image."
      );
    } finally {
      setDownloadingCard(false);
    }
  };

  const handleShareVerdictCard = async () => {
    if (sharingCard) return;
    setSharingCard(true);
    setCardError(null);
    setShareCardStatus(null);
    try {
      const outcome = await shareVerdictCardImage(dossier);
      if (outcome === "shared") {
        setShareCardStatus("Shared card");
        window.setTimeout(() => setShareCardStatus(null), 2200);
      } else if (outcome === "downloaded") {
        setShareCardStatus("PNG saved");
        window.setTimeout(() => setShareCardStatus(null), 2200);
      }
    } catch (err) {
      setCardError(
        err instanceof Error ? err.message : "Could not share the verdict card image."
      );
    } finally {
      setSharingCard(false);
    }
  };

  const evidenceKindMeta = {
    corroboration: { label: "Corroborates (Mutaba'ah)", ink: "text-[#0F6A3C]" },
    contradiction: { label: "Contradicts (Shudhudh)", ink: "text-[#B91C1C]" },
    context: { label: "Context (Qarinah)", ink: "text-[#1436A0]" },
  };

  const claimPropositions =
    dossier.claimBreakdown && dossier.claimBreakdown.length > 0
      ? dossier.claimBreakdown
      : [];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:py-12 space-y-10">
      {/* Top Breadcrumb & Report Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DCE3EF] no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1436A0] hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{resolvedBackLabel}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedSummary ? (
              <Check className="w-3.5 h-3.5 text-[#0F6A3C]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedSummary ? t.dossier.citationCopied : t.dossier.copyCitation}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.dossier.exportMarkdown}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.dossier.printDossier}</span>
          </button>
        </div>
      </div>

      {/* Dossier Masthead */}
      <header className="space-y-5 pb-8 border-b border-[#DCE3EF]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#4C5B73] tabular-nums">
          <span className="font-semibold text-[#EA580C]">DOSSIER {dossier.accessionNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">{t.domains[dossier.category] ?? dossier.category}</span>
          {dossier.detectedInputType && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-[#1436A0] font-medium">
                {t.intake.inputTypeLabels[dossier.detectedInputType]?.label ??
                  INPUT_TYPE_LABELS[dossier.detectedInputType].label}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {t.dossier.loggedPrefix} {formatShortDate(dossier.submittedAt)}
          </span>
          <span aria-hidden="true">·</span>
          <span className={`font-sans font-semibold ${reviewMeta.inkClass}`}>
            {t.reviewStatusLabels[dossier.humanReview.status]}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-[#0B1E59] leading-[1.12] max-w-4xl">
          {dossier.headline}
        </h1>

        {/* Clear Distinction: AI Preliminary vs Human-Certified Decision Banner */}
        <div
          className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 rounded-md border text-xs ${
            isCertified
              ? "border-[#0F6A3C]/30 bg-[#0F6A3C]/[0.04] text-[#0F6A3C]"
              : "border-[#EA580C]/35 bg-[#FFF4EC] text-[#C2410C]"
          }`}
        >
          <div className="flex items-start gap-2">
            {isCertified ? (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <p className="leading-relaxed">
              {isCertified ? (
                <>
                  <strong className="font-semibold">{t.dossier.certifiedBannerTitle}</strong>{" "}
                  {t.dossier.signedOffBy} {dossier.humanReview.assignedEditor}
                  {dossier.humanReview.reviewedAt
                    ? ` (${formatShortDate(dossier.humanReview.reviewedAt)})`
                    : ""}
                  .
                  {dossier.humanReview.verdictOverridden && dossier.humanReview.originalAiVerdict
                    ? ` Original AI assessment: ${VERDICT_META[dossier.humanReview.originalAiVerdict].fullLabel}.`
                    : ""}
                </>
              ) : (
                <>
                  <strong className="font-semibold">{t.dossier.preliminaryBannerTitle}</strong>{" "}
                  {t.dossier.preliminaryBannerBody}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Separated Dual-Framework Verdict Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 rounded-lg overflow-hidden border border-[#DCE3EF] bg-white divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[#DCE3EF]">
          {/* Modern Journalistic Verdict */}
          <div className={`p-6 border-t-2 ${journalisticMeta.ruleClass} space-y-2`}>
            <p className="text-[11px] font-mono text-[#4C5B73]">
              {t.dossier.journalisticVerdictLabel}
            </p>
            <div className={`flex items-center gap-2 text-xl font-serif font-bold ${journalisticMeta.inkClass}`}>
              {journalistic.rating === "true" || journalistic.rating === "mostly_true" ? (
                <ShieldCheck className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              <span>{journalistic.label}</span>
            </div>
            <p className="text-xs text-[#4C5B73] leading-relaxed">
              {journalistic.rationale}
            </p>
          </div>

          {/* Isnad-Inspired Provenance Assessment */}
          <div className={`p-6 border-t-2 ${verdict.ruleClass} space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-mono text-[#4C5B73]">
                {t.dossier.provenanceAssessmentLabel}
              </p>
              <span className="text-[11px] font-mono text-[#4C5B73] tabular-nums">
                {t.dossier.chainLabel}: {CHAIN_COMPLETENESS_LABELS[provenance.chainCompleteness] ?? provenance.chainCompleteness} · {t.dossier.confLabel}:{" "}
                {dossier.confidenceScore}%
              </span>
            </div>
            <div className={`flex items-center gap-2 text-xl font-serif font-bold ${verdict.inkClass}`}>
              {dossier.verdictGrade === "sahih" || dossier.verdictGrade === "hasan" ? (
                <ShieldCheck className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              <span>
                {t.verdictLabels[dossier.verdictGrade] ?? VERDICT_META[dossier.verdictGrade].fullLabel}
              </span>
            </div>
            <p className="text-xs text-[#4C5B73] leading-relaxed">
              {provenance.rationale}
            </p>
          </div>
        </div>

        {/* Executive Summary & Analytical Framework Disclaimer */}
        <div className="bg-[#F6F8FC] rounded-lg border border-[#DCE3EF] p-5 space-y-3">
          <div>
            <p className="text-xs font-medium text-[#4C5B73] mb-1">
              {t.dossier.executiveSummary}
            </p>
            <p className="text-sm sm:text-[15px] text-[#0F172A] leading-relaxed max-w-prose">
              {dossier.executiveSummary}
            </p>
          </div>
          <div className="pt-3 border-t border-[#DCE3EF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-[#4C5B73]">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#1436A0]" />
              <p className="leading-relaxed">
                <strong className="text-[#0F172A] font-medium">
                  {t.dossier.methodNoticeTitle}{" "}
                </strong>
                {t.dossier.methodNoticeBody}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
              <button
                type="button"
                disabled={downloadingCard}
                onClick={() => void handleDownloadVerdictCard()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#1436A0] rounded hover:bg-[#0E287A] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {downloadingCard ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <ImageDown className="w-3 h-3" />
                )}
                <span>{downloadingCard ? "Rendering…" : "Verdict Card (PNG)"}</span>
              </button>
              <button
                type="button"
                disabled={sharingCard}
                onClick={() => void handleShareVerdictCard()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0F6A3C] rounded hover:bg-[#0B532F] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {sharingCard ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Share2 className="w-3 h-3" />
                )}
                <span>
                  {sharingCard
                    ? "Preparing…"
                    : shareCardStatus || "Forward Card"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowCorrectionForm((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap ${
                  showCorrectionForm
                    ? "bg-[#EA580C] text-white border-[#EA580C]"
                    : "bg-white text-[#C2410C] border-[#EA580C]/40 hover:bg-[#FFF4EC]"
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>Report an Error</span>
              </button>
              {reportShareUrl && (
                <>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4C5B73] ps-1">
                    <Share2 className="w-3 h-3" />
                    <span>{secondary.educationCard.shareHeading}:</span>
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareSummaryText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 text-[11px] font-medium text-[#0F6A3C] bg-white border border-[#DCE3EF] rounded hover:bg-[#EDF1F8] transition-colors whitespace-nowrap"
                  >
                    {secondary.educationCard.shareWhatsApp}
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTweetText)}&url=${encodeURIComponent(reportShareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 text-[11px] font-medium text-[#0B1E59] bg-white border border-[#DCE3EF] rounded hover:bg-[#EDF1F8] transition-colors whitespace-nowrap"
                  >
                    {secondary.educationCard.shareX}
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(reportShareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 text-[11px] font-medium text-[#1436A0] bg-white border border-[#DCE3EF] rounded hover:bg-[#EDF1F8] transition-colors whitespace-nowrap"
                  >
                    {secondary.educationCard.shareFacebook}
                  </a>
                </>
              )}
            </div>
          </div>
          {cardError && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] no-print">
              {cardError}
            </p>
          )}
        </div>

        {showCorrectionForm && (
          <div className="no-print">
            <CorrectionRequestForm
              mode="report"
              dossierId={dossier.id}
              accessionNumber={dossier.accessionNumber}
              headline={dossier.headline}
              onClose={() => setShowCorrectionForm(false)}
            />
          </div>
        )}
      </header>

      {/* Asymmetric 70/30 Editorial Canvas + Margin Governance Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Main Reading & Investigation Canvas (8 cols) */}
        <div className="lg:col-span-8 min-w-0 space-y-12">
          {/* Inline Human Sign-Off Form when toggled by verified staff */}
          {showSignOffForm && canReview && (
            <div className="no-print">
              <EditorialSignOffPanel
                dossier={dossier}
                onSaveReview={(payload) => {
                  onSaveHumanReview(payload);
                  setShowSignOffForm(false);
                }}
                onClose={() => setShowSignOffForm(false)}
              />
            </div>
          )}

          {/* Section 01: Matn & Claim-by-Claim Verification Breakdown */}
          <section id="section-01" className="scroll-mt-24 space-y-5">
            <div className="pb-3 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {t.dossier.section01Title}
              </h2>
            </div>

            <div className="bg-white border border-[#DCE3EF] p-6 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#4C5B73]">
                  {t.dossier.submittedEvidence}
                  {dossier.detectedInputType
                    ? ` · ${
                        t.intake.inputTypeLabels[dossier.detectedInputType]?.label ??
                        INPUT_TYPE_LABELS[dossier.detectedInputType].label
                      }`
                    : ""}
                </p>
                <blockquote className="font-serif text-xl sm:text-2xl italic text-[#0F172A] leading-relaxed">
                  &ldquo;{dossier.claimText}&rdquo;
                </blockquote>
                {isSafeHttpUrl(dossier.submittedSourceUrl) && dossier.submittedSourceUrl && (
                  <a
                    href={dossier.submittedSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#1436A0] hover:underline pt-1"
                  >
                    <span>{t.dossier.userProvidedUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Submitted Media Attachment Previews */}
              {dossier.submittedAttachments && dossier.submittedAttachments.length > 0 && (
                <div className="pt-4 border-t border-[#EDF1F8] space-y-2.5">
                  <p className="text-[11px] font-mono text-[#4C5B73]">
                    {t.dossier.attachedMedia} ({dossier.submittedAttachments.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {dossier.submittedAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-3 p-2.5 rounded-lg bg-[#F6F8FC] border border-[#DCE3EF]"
                      >
                        {att.previewDataUrl && (
                          <img
                            src={att.previewDataUrl}
                            alt={`Submitted ${att.kind}: ${att.name}`}
                            className="w-12 h-12 rounded object-cover shrink-0 bg-[#EDF1F8]"
                          />
                        )}
                        <div className="min-w-0 text-xs">
                          <p className="font-medium text-[#0F172A] truncate">{att.name}</p>
                          <p className="text-[11px] text-[#4C5B73] tabular-nums">
                            {att.kind.charAt(0).toUpperCase() + att.kind.slice(1)}
                            {att.frameCount
                              ? ` · ${att.frameCount} ${pluralize(att.frameCount, "frame")}`
                              : ""}
                            {att.durationSec ? ` · ${formatDuration(att.durationSec)}` : ""}
                            {` · ${formatFileSize(att.sizeBytes)}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Article Extraction & Media Processing Transparency Notes */}
              {(dossier.extractedEvidence?.urlExtractions?.length ||
                Boolean(dossier.extractedEvidence?.mediaAnalysis?.transcript) ||
                (dossier.extractedEvidence?.mediaAnalysis?.limitations?.length ?? 0) > 0) && (
                <div className="pt-4 border-t border-[#EDF1F8] space-y-2.5 text-xs">
                  {dossier.extractedEvidence?.mediaAnalysis?.transcript && (
                    <div className="p-3 rounded-lg bg-[#F6F8FC] border border-[#DCE3EF] text-[#0F172A]">
                      <p className="font-semibold text-[#1436A0]">
                        Voice Note Transcript
                      </p>
                      <p className="mt-1 text-[#0F172A]/90 leading-relaxed whitespace-pre-wrap">
                        &ldquo;{dossier.extractedEvidence.mediaAnalysis.transcript}&rdquo;
                      </p>
                    </div>
                  )}

                  {dossier.extractedEvidence?.urlExtractions?.map((u) => (
                    <div
                      key={u.url}
                      className={`p-3 rounded-lg border ${
                        u.status === "extracted"
                          ? "bg-[#0F6A3C]/[0.04] border-[#0F6A3C]/20 text-[#0F6A3C]"
                          : "bg-[#B45309]/[0.05] border-[#B45309]/25 text-[#92400E]"
                      }`}
                    >
                      <p className="font-semibold">
                        {u.status === "extracted"
                          ? `${t.dossier.urlExtractedTitle}${u.publisher ? ` · ${u.publisher}` : ""}`
                          : t.dossier.urlUnavailableTitle}
                      </p>
                      <p className="mt-0.5 text-[#0F172A]/80 leading-relaxed">
                        {u.status === "extracted"
                          ? [
                              u.title,
                              u.author ? `By ${u.author}` : "",
                              u.publishedAt ? `Published ${u.publishedAt}` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ") || u.url
                          : u.reason || "Publisher blocked or restricted automated access."}
                      </p>
                    </div>
                  ))}

                  {dossier.extractedEvidence?.mediaAnalysis?.limitations?.map((note, idx) => (
                    <div
                      key={`lim-${idx}`}
                      className="p-3 rounded-lg bg-[#FFF4EC] border border-[#EA580C]/25 text-[#9A3412]"
                    >
                      <p className="font-semibold">{t.dossier.mediaLimitationTitle}</p>
                      <p className="mt-0.5 leading-relaxed">{note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Education Verification & Scam Safety Card */}
            {dossier.educationContext &&
              (dossier.educationContext.scamRiskLevel !== "none" ||
                dossier.educationContext.redFlags.length > 0 ||
                Boolean(dossier.educationContext.academicSession) ||
                Boolean(dossier.educationContext.officialPortalUrl) ||
                Boolean(dossier.educationContext.studentSafetyAdvice)) && (() => {
                const edu = dossier.educationContext;
                const riskTopBorder =
                  edu.scamRiskLevel === "high"
                    ? "border-t-[#B91C1C]"
                    : edu.scamRiskLevel === "moderate"
                      ? "border-t-[#B45309]"
                      : "border-t-[#1436A0]";
                const riskLabel =
                  edu.scamRiskLevel === "high"
                    ? secondary.educationCard.riskHigh
                    : edu.scamRiskLevel === "moderate"
                      ? secondary.educationCard.riskModerate
                      : secondary.educationCard.riskLow;
                const riskTextClass =
                  edu.scamRiskLevel === "high"
                    ? "text-[#B91C1C]"
                    : edu.scamRiskLevel === "moderate"
                      ? "text-[#B45309]"
                      : "text-[#1436A0]";
                const hasSafePortal =
                  Boolean(edu.officialPortalUrl) && isSafeHttpUrl(edu.officialPortalUrl);

                return (
                  <div
                    className={`bg-white rounded-lg border border-[#DCE3EF] border-t-2 ${riskTopBorder} p-5 space-y-4`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EDF1F8]">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-[#1436A0] shrink-0" />
                        <h3 className="text-xs font-mono font-medium text-[#0B1E59]">
                          {secondary.educationCard.eyebrow}
                        </h3>
                      </div>
                      <span className={`text-xs font-semibold ${riskTextClass}`}>
                        {riskLabel}
                      </span>
                    </div>

                    {(edu.academicSession || hasSafePortal) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        {edu.academicSession && (
                          <div>
                            <p className="font-mono text-[11px] text-[#4C5B73]">
                              {secondary.educationCard.academicSession}
                            </p>
                            <p className="mt-0.5 font-semibold text-[#0F172A] tabular-nums">
                              {edu.academicSession}
                            </p>
                          </div>
                        )}
                        {hasSafePortal && edu.officialPortalUrl && (
                          <div>
                            <p className="font-mono text-[11px] text-[#4C5B73]">
                              {secondary.educationCard.officialPortal}
                            </p>
                            <a
                              href={edu.officialPortalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#1436A0] hover:text-[#EA580C] hover:underline"
                            >
                              <span>{secondary.educationCard.openPortal}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {edu.redFlags.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#B91C1C]">
                          {secondary.educationCard.redFlagsTitle}
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#0F172A] list-disc ps-5">
                          {edu.redFlags.map((flag, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {flag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {edu.studentSafetyAdvice && (
                      <p className="text-xs text-[#4C5B73] bg-[#F6F8FC] border border-[#DCE3EF] rounded-md px-3.5 py-2.5 leading-relaxed">
                        {edu.studentSafetyAdvice}
                      </p>
                    )}
                  </div>
                );
              })()}

            {/* Claim-by-Claim Decomposition */}
            {claimPropositions.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono text-[#0F172A]">
                    INDEPENDENT FACTUAL PROPOSITIONS ({claimPropositions.length})
                  </h3>
                  <span className="text-xs text-[#4C5B73]">
                    Each verifiable element evaluated separately
                  </span>
                </div>
                <div className="bg-white rounded-lg overflow-hidden border border-[#DCE3EF] divide-y divide-[#DCE3EF]">
                  {claimPropositions.map((prop, idx) => {
                    const pMeta =
                      JOURNALISTIC_RATING_META[prop.rating] ??
                      JOURNALISTIC_RATING_META.unverified;
                    return (
                      <article key={prop.id} className="p-5 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span className="font-mono text-xs text-[#4C5B73] tabular-nums pt-0.5 shrink-0">
                              {String(idx + 1).padStart(2, "0")}.
                            </span>
                            <p className="text-sm font-semibold text-[#0F172A] leading-snug break-words">
                              {prop.proposition}
                            </p>
                          </div>
                          <span className={`text-xs font-semibold ps-7 sm:ps-0 self-start sm:self-auto sm:whitespace-nowrap shrink-0 ${pMeta.inkClass}`}>
                            {prop.ratingLabel}
                          </span>
                        </div>
                        <p className="text-sm text-[#4C5B73] leading-relaxed ps-7">
                          {prop.evidenceSummary}
                        </p>
                        {(prop.supportingSources.length > 0 ||
                          prop.verifiedUrls.length > 0 ||
                          prop.statusNote) && (
                          <div className="ps-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4C5B73]">
                            {prop.statusNote && (
                              <span className="font-medium text-[#0F172A]">{prop.statusNote}</span>
                            )}
                            {prop.supportingSources.length > 0 && (
                              <span>Sources: {prop.supportingSources.join(", ")}</span>
                            )}
                            {prop.verifiedUrls.map((u, uIdx) =>
                              isSafeHttpUrl(u.url) ? (
                                <a
                                  key={`${u.url}-${uIdx}`}
                                  href={u.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#1436A0] hover:underline"
                                >
                                  <span>
                                    {u.origin === "user_provided"
                                      ? "User reference"
                                      : `Citation ${uIdx + 1}`}
                                  </span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-2">
                <h3 className="text-xs font-semibold text-[#4C5B73]">Core Claim</h3>
                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {dossier.matnAnalysis.coreAssertion}
                </p>
              </div>
              <div className="bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-2">
                <h3 className="text-xs font-semibold text-[#0F6A3C]">Verified Primary Record</h3>
                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {dossier.matnAnalysis.verifiedRecord}
                </p>
              </div>
            </div>

            {dossier.matnAnalysis.textualDistortions.length > 0 && (
              <div className="bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#B91C1C]">
                  Textual Distortions &amp; Omissions Identified
                </h3>
                <ul className="space-y-2 text-sm text-[#0F172A] list-disc ps-5">
                  {dossier.matnAnalysis.textualDistortions.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-sm text-[#4C5B73] leading-relaxed">
              <strong className="text-[#0F172A] font-medium">Contextual Framing: </strong>
              {dossier.matnAnalysis.contextNotes}
            </p>
          </section>

          {/* Section 02: Interactive Chain of Transmission (Isnad Lineage) */}
          <section id="section-02" className="scroll-mt-24 space-y-5">
            <div className="pb-3 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {secondary.report.section02Title}
              </h2>
              <p className="text-sm text-[#4C5B73] mt-1">
                Only documented connections are linked. Missing sources appear clearly as
                undocumented or broken links.
              </p>
            </div>

            <IsnadChainGraph
              chain={dossier.isnadChain}
              onInvestigateLink={handleInvestigateLink}
              investigatingLinkId={investigatingLinkId}
            />

            {/* Evidentiary Defects ('Ilal) */}
            {dossier.defectsIdentified.length > 0 && (
              <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-4">
                <h3 className="text-xs font-semibold text-[#B91C1C]">
                  Evidentiary &amp; Provenance Defects (&apos;Ilal) Recorded
                </h3>
                <div className="divide-y divide-[#DCE3EF]">
                  {dossier.defectsIdentified.map((defect, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                          <span>{defect.term}</span>
                        </span>
                        <span className="text-xs font-mono text-[#4C5B73] shrink-0">
                          Severity: {defect.severity}
                        </span>
                      </div>
                      <p className="text-sm text-[#4C5B73] leading-relaxed ps-6">
                        {defect.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Section 03: Transparent Source Credibility Assessment Matrix */}
          <section id="section-03" className="scroll-mt-24 space-y-5">
            <div className="pb-3 border-b border-[#DCE3EF] space-y-1.5">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {secondary.report.section03Title}
              </h2>
              <p className="text-sm text-[#4C5B73]">
                Weights: Independence 20% · Precision 25% · Primary Access 25% ·
                Transparency 15% · Corroboration 15%. Click any row to see the reason behind each score.
              </p>
            </div>

            <div className="w-full bg-white rounded-lg border border-[#DCE3EF] overflow-x-auto">
              <table className="w-full min-w-[680px] text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE3EF] bg-[#F6F8FC] text-xs font-mono text-[#4C5B73]">
                    <th className="py-3 px-4 font-medium whitespace-nowrap">Source &amp; Classification</th>
                    <th className="py-3 px-2.5 font-medium text-end whitespace-nowrap">Indep.</th>
                    <th className="py-3 px-2.5 font-medium text-end whitespace-nowrap">Prec.</th>
                    <th className="py-3 px-2.5 font-medium text-end whitespace-nowrap">Access</th>
                    <th className="py-3 px-2.5 font-medium text-end whitespace-nowrap">Transp.</th>
                    <th className="py-3 px-2.5 font-medium text-end whitespace-nowrap">Corrob.</th>
                    <th className="py-3 px-4 font-medium text-end whitespace-nowrap">Composite</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EF] text-sm">
                  {dossier.sourceAssessments.map((src) => {
                    const composite = computeCompositeCredibility(src);
                    const safeUrl = isSafeHttpUrl(src.url);
                    const isExpanded = expandedSourceId === src.id;
                    const urlMeta =
                      URL_STATUS_META[src.urlStatus ?? (safeUrl ? "verified_citation" : "none")];

                    return (
                      <React.Fragment key={src.id}>
                        <tr className="hover:bg-[#F6F8FC]/70 transition-colors">
                          <td className="py-4 px-4 align-top max-w-xs">
                            <div className="font-medium text-[#0F172A]">
                              {safeUrl ? (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 hover:text-[#1436A0] hover:underline"
                                >
                                  <span>{src.name}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              ) : (
                                src.name
                              )}
                            </div>
                            <div className="mt-1 text-xs text-[#4C5B73]">
                              {src.sourceType} · Stance:{" "}
                              <span className="font-medium text-[#0F172A]">{src.stance}</span>
                            </div>
                            <div className={`mt-0.5 text-[11px] ${urlMeta.inkClass}`}>
                              {urlMeta.label}
                            </div>
                            <p className="mt-1.5 text-xs text-[#4C5B73] leading-relaxed">
                              {src.notes}
                            </p>
                            <button
                              type="button"
                              onClick={() => setExpandedSourceId(isExpanded ? null : src.id)}
                              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#1436A0] hover:underline no-print"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="w-3 h-3" />
                                  <span>Hide scoring basis</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3 h-3" />
                                  <span>Inspect scoring basis</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-4 px-2.5 text-end font-mono text-xs tabular-nums text-[#0F172A] align-top">
                            {src.independence}
                          </td>
                          <td className="py-4 px-2.5 text-end font-mono text-xs tabular-nums text-[#0F172A] align-top">
                            {src.precision}
                          </td>
                          <td className="py-4 px-2.5 text-end font-mono text-xs tabular-nums text-[#0F172A] align-top">
                            {src.primaryAccess}
                          </td>
                          <td className="py-4 px-2.5 text-end font-mono text-xs tabular-nums text-[#0F172A] align-top">
                            {src.transparency}
                          </td>
                          <td className="py-4 px-2.5 text-end font-mono text-xs tabular-nums text-[#0F172A] align-top">
                            {src.corroboration}
                          </td>
                          <td className="py-4 px-4 text-end font-mono text-sm font-medium tabular-nums text-[#1436A0] align-top">
                            {composite}/100
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#F6F8FC]">
                            <td colSpan={7} className="px-5 py-4 text-xs">
                              <p className="font-mono text-[11px] text-[#4C5B73] mb-3">
                                EVIDENTIARY BASIS FOR {src.name.toUpperCase()}
                              </p>
                              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                  <dt className="font-semibold text-[#0F172A]">
                                    Independence (20%) · {src.independence}
                                  </dt>
                                  <dd className="mt-1 text-[#4C5B73] leading-relaxed">
                                    {src.criteriaBasis?.independence ||
                                      "Assessed from source institutional type, funding independence, and mandate."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#0F172A]">
                                    Precision (25%) · {src.precision}
                                  </dt>
                                  <dd className="mt-1 text-[#4C5B73] leading-relaxed">
                                    {src.criteriaBasis?.precision ||
                                      "Assessed from specificity of dates, figures, and attribution accuracy."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#0F172A]">
                                    Primary Access (25%) · {src.primaryAccess}
                                  </dt>
                                  <dd className="mt-1 text-[#4C5B73] leading-relaxed">
                                    {src.criteriaBasis?.primaryAccess ||
                                      "Assessed from direct proximity to original records or datasets."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#0F172A]">
                                    Transparency (15%) · {src.transparency}
                                  </dt>
                                  <dd className="mt-1 text-[#4C5B73] leading-relaxed">
                                    {src.criteriaBasis?.transparency ||
                                      "Assessed from visible citations, methodology notes, and author naming."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#0F172A]">
                                    Corroboration (15%) · {src.corroboration}
                                  </dt>
                                  <dd className="mt-1 text-[#4C5B73] leading-relaxed">
                                    {src.criteriaBasis?.corroboration ||
                                      "Assessed from cross-agreement with independent primary sources."}
                                  </dd>
                                </div>
                              </dl>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 04: Cross-Checked Evidence & Live Targeted Cross-Check */}
          <section id="section-04" className="scroll-mt-24 space-y-5">
            <div className="pb-3 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {secondary.report.section04Title}
              </h2>
            </div>

            <div className="space-y-4">
              {dossier.evidenceCrossChecks.map((ev) => {
                const kindMeta = evidenceKindMeta[ev.kind] ?? evidenceKindMeta.context;
                const safeEvUrl = isSafeHttpUrl(ev.sourceUrl);
                return (
                  <article
                    key={ev.id}
                    className="bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className={`font-medium ${kindMeta.ink}`}>{kindMeta.label}</span>
                      <div className="flex items-center gap-2 text-[#4C5B73] font-mono tabular-nums">
                        {ev.addedByHuman && (
                          <>
                            <span className="font-sans text-[#1436A0] font-medium">
                              Editor Cross-Check
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{ev.date}</span>
                      </div>
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#0F172A]">
                      {ev.title}
                    </h3>

                    <p className="text-sm text-[#4C5B73] leading-relaxed max-w-prose">
                      {ev.detail}
                    </p>

                    <div className="pt-1 text-xs text-[#4C5B73] flex flex-wrap items-center gap-2">
                      <span>Source:</span>
                      {safeEvUrl && ev.sourceUrl ? (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1436A0] font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <span>{ev.sourceName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[#0F172A] font-medium">{ev.sourceName}</span>
                      )}
                      {ev.urlStatus === "unverified_removed" && (
                        <span className="text-[#B45309] italic">
                          (unverified URL omitted)
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Live Reviewer Follow-Up Cross-Check Bar */}
            <div className="bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-3 no-print">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Run Targeted Evidence Cross-Check
                </h3>
                <p className="text-xs text-[#4C5B73] mt-0.5">
                  Search live primary sources on a specific date, figure, or link and attach the
                  citation-validated finding to this dossier.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runLiveCrossCheck(crossCheckQuery);
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  value={crossCheckQuery}
                  onChange={(e) => setCrossCheckQuery(e.target.value)}
                  placeholder="e.g., Verify whether the cited agency published an official statement on this date..."
                  aria-label="Targeted evidence cross-check question"
                  className="flex-1 px-3.5 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#55657E] focus:bg-white focus:border-[#1436A0] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isCrossChecking || crossCheckQuery.trim().length < 5}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {isCrossChecking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{isCrossChecking ? "Checking..." : "Cross-Check Live"}</span>
                </button>
              </form>
              {crossCheckError && (
                <p role="alert" className="text-xs text-[#B91C1C]">
                  {crossCheckError}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sticky Margin Governance Rail (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          {/* Quick Section Navigation */}
          <nav
            aria-label="Report sections"
            className="hidden lg:block bg-white rounded-lg border border-[#DCE3EF] p-5 space-y-2.5 no-print"
          >
            <p className="text-xs font-semibold text-[#4C5B73]">
              {secondary.report.reportSections}
            </p>
            <ul className="space-y-1.5 text-xs">
              {[
                { href: "#section-01", num: "01", label: t.dossier.section01Title.replace(/^01\.\s*/, "") },
                { href: "#section-02", num: "02", label: secondary.report.jump02 },
                { href: "#section-03", num: "03", label: secondary.report.jump03 },
                { href: "#section-04", num: "04", label: secondary.report.jump04 },
              ].map((sec) => (
                <li key={sec.href}>
                  <a
                    href={sec.href}
                    className="flex items-center gap-2 py-1 text-[#4C5B73] hover:text-[#1436A0] transition-colors"
                  >
                    <span className="font-mono text-[#EA580C] tabular-nums">{sec.num}.</span>
                    <span>{sec.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Human Review Accountability Card */}
          <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#DCE3EF]">
              <h2 className="text-xs font-semibold text-[#4C5B73]">
                {secondary.report.humanAccountability}
              </h2>
              <span className={`text-xs font-semibold ${reviewMeta.inkClass}`}>
                {t.reviewStatusLabels[dossier.humanReview.status]}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              {dossier.humanReview.editorPortrait && !portraitFailed ? (
                <img
                  src={dossier.humanReview.editorPortrait}
                  alt={dossier.humanReview.assignedEditor}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-12 h-12 rounded-full object-cover border border-[#DCE3EF] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#EDF1F8] border border-[#DCE3EF] flex items-center justify-center text-[#1436A0] shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F172A] truncate">
                  {dossier.humanReview.assignedEditor}
                </p>
                <p className="text-xs text-[#4C5B73] truncate">
                  {dossier.humanReview.editorTitle}
                </p>
              </div>
            </div>

            {dossier.humanReview.editorialNotes && (
              <div className="p-3.5 bg-[#F6F8FC] border border-[#DCE3EF] text-xs text-[#0F172A] leading-relaxed">
                <span className="block font-mono text-[11px] text-[#4C5B73] mb-1">
                  Editorial Note
                </span>
                {dossier.humanReview.editorialNotes}
              </div>
            )}

            {/* Verification Checklist Status */}
            <div className="space-y-2 text-xs">
              <p className="font-medium text-[#0F172A]">Verification Checklist</p>
              <ul className="space-y-1.5 text-[#4C5B73]">
                {VERIFICATION_CHECKLIST_ITEMS.map((item) => {
                  const ok = dossier.humanReview.checklist[item.key];
                  return { ok, label: item.label };
                }).map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        c.ok ? "text-[#0F6A3C]" : "text-[#BCC7DC]"
                      }`}
                    />
                    <span className={c.ok ? "text-[#0F172A]" : "text-[#55657E]"}>
                      {c.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {canReview ? (
              <button
                type="button"
                onClick={() => setShowSignOffForm((prev) => !prev)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] transition-colors no-print"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>
                  {showSignOffForm
                    ? "Hide Review Form"
                    : isCertified
                      ? "Update Review"
                      : "Review & Sign Off"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRequireAuth?.()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1436A0] bg-[#EDF1F8] rounded-md hover:bg-[#E1E8F4] transition-colors no-print"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>

          {/* URL Verification Audit Summary */}
          {dossier.urlValidation && (
            <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-3">
              <h2 className="text-xs font-semibold text-[#4C5B73]">Citation Integrity Check</h2>
              <dl className="grid grid-cols-3 gap-3 text-center pt-1">
                <div className="rounded-md border border-[#DCE3EF] bg-[#F6F8FC] py-2.5 px-2">
                  <dt className="text-[11px] text-[#4C5B73]">In-Report</dt>
                  <dd className="font-mono text-base font-medium text-[#0F6A3C] tabular-nums">
                    {dossier.urlValidation.verifiedCitationUrls}
                  </dd>
                </div>
                <div className="rounded-md border border-[#DCE3EF] bg-[#F6F8FC] py-2.5 px-2">
                  <dt className="text-[11px] text-[#4C5B73]">Retrieved Sources</dt>
                  <dd className="font-mono text-base font-medium text-[#1436A0] tabular-nums">
                    {dossier.groundedCitations.length}
                  </dd>
                </div>
                <div className="rounded-md border border-[#DCE3EF] bg-[#F6F8FC] py-2.5 px-2">
                  <dt className="text-[11px] text-[#4C5B73]">Removed</dt>
                  <dd className="font-mono text-base font-medium text-[#B45309] tabular-nums">
                    {dossier.urlValidation.unverifiedUrlsRemoved}
                  </dd>
                </div>
              </dl>
              <p className="text-[11px] text-[#4C5B73] leading-relaxed">
                Every link is checked against retrieved search sources or your{" "}
                {dossier.urlValidation.userProvidedUrls}{" "}
                {pluralize(dossier.urlValidation.userProvidedUrls, "user reference")}.
                Unsupported links are automatically removed.
              </p>
            </div>
          )}

          {/* Open Editor Questions */}
          {dossier.humanReviewQuestions.length > 0 && (
            <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-3">
              <h2 className="text-xs font-semibold text-[#4C5B73]">
                Open Questions for Editor
              </h2>
              <ul className="space-y-2.5 text-xs text-[#0F172A] leading-relaxed list-decimal ps-4">
                {dossier.humanReviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Retrieved Sources */}
          {dossier.groundedCitations.length > 0 && (
            <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-3">
              <h2 className="text-xs font-semibold text-[#4C5B73]">
                Retrieved Sources ({dossier.groundedCitations.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {dossier.groundedCitations.map((cite, idx) =>
                  isSafeHttpUrl(cite.url) ? (
                    <li key={`${cite.url}-${idx}`} className="truncate">
                      <a
                        href={cite.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#1436A0] hover:underline max-w-full"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{cite.title || cite.url}</span>
                      </a>
                    </li>
                  ) : null
                )}
              </ul>
            </div>
          )}

          {/* Permanent Accountability Audit Trail */}
          <div className="bg-white rounded-lg border border-[#DCE3EF] p-6 space-y-4">
            <h2 className="text-xs font-semibold text-[#4C5B73]">
              Report History
            </h2>
            <ol className="space-y-4 divide-y divide-[#DCE3EF]">
              {dossier.auditTrail.map((entry) => (
                <li key={entry.id} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#4C5B73] tabular-nums">
                    <span>{formatTimestamp(entry.timestamp)}</span>
                    <span className={VERDICT_META[entry.verdictAtStep].inkClass}>
                      {VERDICT_META[entry.verdictAtStep].arabicTerm}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {entry.action} — {entry.actor}
                  </p>
                  <p className="text-xs text-[#4C5B73] leading-relaxed">{entry.rationale}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
};
