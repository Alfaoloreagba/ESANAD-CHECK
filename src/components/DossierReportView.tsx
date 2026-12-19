import React, { useState } from "react";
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
  Info,
  Loader2,
  Printer,
  Search,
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
  computeCompositeCredibility,
  deriveJournalisticVerdict,
  deriveProvenanceAssessment,
  formatShortDate,
  formatTimestamp,
  isSafeHttpUrl,
  JOURNALISTIC_RATING_META,
  REVIEW_STATUS_META,
  URL_STATUS_META,
  VERDICT_META,
} from "../utils/verdictMeta";
import { buildMarkdownReport, downloadTextFile } from "../utils/reportExport";
import { IsnadChainGraph } from "./IsnadChainGraph";
import { EditorialSignOffPanel } from "./EditorialSignOffPanel";

interface DossierReportViewProps {
  dossier: VerificationDossier;
  backLabel?: string;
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
  backLabel = "Back to Archive",
  onBack,
  onSaveHumanReview,
  onAppendEvidence,
}) => {
  const [showSignOffForm, setShowSignOffForm] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [crossCheckQuery, setCrossCheckQuery] = useState("");
  const [isCrossChecking, setIsCrossChecking] = useState(false);
  const [investigatingLinkId, setInvestigatingLinkId] = useState<string | null>(null);
  const [crossCheckError, setCrossCheckError] = useState<string | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);

  const verdict = VERDICT_META[dossier.verdictGrade];
  const journalistic = deriveJournalisticVerdict(dossier);
  const journalisticMeta =
    JOURNALISTIC_RATING_META[journalistic.rating] ?? JOURNALISTIC_RATING_META.unverified;
  const provenance = deriveProvenanceAssessment(dossier);
  const reviewMeta = REVIEW_STATUS_META[dossier.humanReview.status];
  const isCertified = reviewMeta.isHumanCertified;

  const runLiveCrossCheck = async (queryText: string, linkId?: string) => {
    if (!queryText.trim() || isCrossChecking) return;
    setIsCrossChecking(true);
    setInvestigatingLinkId(linkId ?? null);
    setCrossCheckError(null);

    try {
      const response = await fetch("/api/crosscheck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claim: dossier.claimText,
          focusQuery: queryText.trim(),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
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
    const summaryText = `${dossier.accessionNumber} | Journalistic Verdict: ${journalistic.label} | Isnad Provenance: ${provenance.label} (${dossier.confidenceScore}%)\nStatus: ${reviewMeta.label}\n${dossier.headline}\n\nSummary: ${dossier.executiveSummary}`;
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

  const evidenceKindMeta = {
    corroboration: { label: "Corroborates (Mutaba'ah)", ink: "text-[#14532D]" },
    contradiction: { label: "Contradicts (Shudhudh)", ink: "text-[#991B1B]" },
    context: { label: "Context (Qarinah)", ink: "text-[#1B365D]" },
  };

  const claimPropositions =
    dossier.claimBreakdown && dossier.claimBreakdown.length > 0
      ? dossier.claimBreakdown
      : [];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:py-12 space-y-10">
      {/* Top Breadcrumb & Report Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5DFD5] no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5E5A54] hover:text-[#1A1918] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A1918] bg-white border border-[#E5DFD5] rounded-md hover:bg-[#F3EFE8] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedSummary ? (
              <Check className="w-3.5 h-3.5 text-[#14532D]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedSummary ? "Citation Copied" : "Copy Citation"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A1918] bg-white border border-[#E5DFD5] rounded-md hover:bg-[#F3EFE8] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report (.md)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A1918] bg-white border border-[#E5DFD5] rounded-md hover:bg-[#F3EFE8] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Dossier</span>
          </button>
        </div>
      </div>

      {/* Dossier Masthead */}
      <header className="space-y-5 pb-8 border-b border-[#E5DFD5]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#5E5A54] tabular-nums">
          <span className="font-medium text-[#1A1918]">DOSSIER {dossier.accessionNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">{dossier.category}</span>
          <span aria-hidden="true">·</span>
          <span>Logged {formatShortDate(dossier.submittedAt)}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-sans font-semibold ${reviewMeta.inkClass}`}>
            {reviewMeta.label}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-[#1A1918] leading-[1.12] max-w-4xl">
          {dossier.headline}
        </h1>

        {/* Clear Distinction: AI Preliminary vs Human-Certified Decision Banner */}
        <div
          className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 border text-xs ${
            isCertified
              ? "border-[#14532D]/30 bg-[#14532D]/[0.04] text-[#14532D]"
              : "border-[#92400E]/35 bg-[#92400E]/[0.05] text-[#92400E]"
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
                  <strong className="font-semibold">Human-Certified Editorial Decision:</strong>{" "}
                  Signed off by {dossier.humanReview.assignedEditor}
                  {dossier.humanReview.reviewedAt
                    ? ` on ${formatShortDate(dossier.humanReview.reviewedAt)}`
                    : ""}
                  .
                  {dossier.humanReview.verdictOverridden && dossier.humanReview.originalAiVerdict
                    ? ` Amended from original AI preliminary grade (${VERDICT_META[dossier.humanReview.originalAiVerdict].arabicTerm}).`
                    : ""}
                </>
              ) : (
                <>
                  <strong className="font-semibold">
                    AI-Generated Preliminary Assessment — Not Yet Human Certified:
                  </strong>{" "}
                  Findings below were generated automatically from retrieved sources and await
                  named editorial sign-off at the Human Review Desk.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Separated Dual-Framework Verdict Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#E5DFD5] bg-white divide-y md:divide-y-0 md:divide-x divide-[#E5DFD5]">
          {/* Modern Journalistic Verdict */}
          <div className={`p-6 border-t-2 ${journalisticMeta.ruleClass} space-y-2`}>
            <p className="text-[11px] font-mono text-[#5E5A54]">
              MODERN JOURNALISTIC FACT-CHECK VERDICT
            </p>
            <div className={`flex items-center gap-2 text-xl font-serif font-bold ${journalisticMeta.inkClass}`}>
              {journalistic.rating === "true" || journalistic.rating === "mostly_true" ? (
                <ShieldCheck className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              <span>{journalistic.label}</span>
            </div>
            <p className="text-xs text-[#5E5A54] leading-relaxed">
              {journalistic.rationale}
            </p>
          </div>

          {/* Isnad-Inspired Provenance Assessment */}
          <div className={`p-6 border-t-2 ${verdict.ruleClass} space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-mono text-[#5E5A54]">
                ISNAD-INSPIRED PROVENANCE ASSESSMENT
              </p>
              <span className="text-[11px] font-mono text-[#5E5A54] tabular-nums">
                Chain: {provenance.chainCompleteness} · Conf: {dossier.confidenceScore}%
              </span>
            </div>
            <div className={`flex items-center gap-2 text-xl font-serif font-bold ${verdict.inkClass}`}>
              {dossier.verdictGrade === "sahih" || dossier.verdictGrade === "hasan" ? (
                <ShieldCheck className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              <span>{provenance.label}</span>
            </div>
            <p className="text-xs text-[#5E5A54] leading-relaxed">
              {provenance.rationale}
            </p>
          </div>
        </div>

        {/* Executive Summary & Analytical Framework Disclaimer */}
        <div className="bg-[#FBF9F5] border border-[#E5DFD5] p-5 space-y-3">
          <div>
            <p className="text-[11px] font-mono text-[#5E5A54] mb-1">EXECUTIVE SUMMARY</p>
            <p className="text-sm sm:text-[15px] text-[#1A1918] leading-relaxed max-w-prose">
              {dossier.executiveSummary}
            </p>
          </div>
          <div className="pt-3 border-t border-[#E5DFD5] flex items-start gap-2 text-xs text-[#5E5A54]">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#1B365D]" />
            <p className="leading-relaxed">
              <strong className="text-[#1A1918] font-medium">Methodological Notice: </strong>
              Classical Hadith terms (<em>Isnad, Muttasil, Munqati&apos;, &apos;Adalah, Dabt, Matn</em>)
              are adapted here strictly as a transparent journalistic provenance rubric. They are
              not formal Islamic Hadith authentication rulings.
            </p>
          </div>
        </div>
      </header>

      {/* Asymmetric 70/30 Editorial Canvas + Margin Governance Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Main Reading & Investigation Canvas (8 cols) */}
        <div className="lg:col-span-8 space-y-12">
          {/* Inline Human Sign-Off Form when toggled */}
          {showSignOffForm && (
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
          <section className="space-y-5">
            <div className="pb-3 border-b border-[#E5DFD5]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                01. Claim-by-Claim &amp; Textual Analysis (Matn)
              </h2>
            </div>

            <div className="bg-white border border-[#E5DFD5] p-6 space-y-2">
              <p className="text-xs font-mono text-[#5E5A54]">SUBMITTED STATEMENT</p>
              <blockquote className="font-serif text-xl sm:text-2xl italic text-[#1A1918] leading-relaxed">
                &ldquo;{dossier.claimText}&rdquo;
              </blockquote>
              {isSafeHttpUrl(dossier.submittedSourceUrl) && dossier.submittedSourceUrl && (
                <a
                  href={dossier.submittedSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#1B365D] hover:underline pt-1"
                >
                  <span>User-provided reference URL</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Claim-by-Claim Decomposition */}
            {claimPropositions.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono text-[#1A1918]">
                    INDEPENDENT FACTUAL PROPOSITIONS ({claimPropositions.length})
                  </h3>
                  <span className="text-xs text-[#5E5A54]">
                    Each verifiable element evaluated separately
                  </span>
                </div>
                <div className="bg-white border border-[#E5DFD5] divide-y divide-[#E5DFD5]">
                  {claimPropositions.map((prop, idx) => {
                    const pMeta =
                      JOURNALISTIC_RATING_META[prop.rating] ??
                      JOURNALISTIC_RATING_META.unverified;
                    return (
                      <article key={prop.id} className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span className="font-mono text-xs text-[#5E5A54] tabular-nums pt-0.5 shrink-0">
                              {String(idx + 1).padStart(2, "0")}.
                            </span>
                            <p className="text-sm font-semibold text-[#1A1918] leading-snug">
                              {prop.proposition}
                            </p>
                          </div>
                          <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${pMeta.inkClass}`}>
                            {prop.ratingLabel}
                          </span>
                        </div>
                        <p className="text-sm text-[#5E5A54] leading-relaxed pl-7">
                          {prop.evidenceSummary}
                        </p>
                        {(prop.supportingSources.length > 0 ||
                          prop.verifiedUrls.length > 0 ||
                          prop.statusNote) && (
                          <div className="pl-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E5A54]">
                            {prop.statusNote && (
                              <span className="font-medium text-[#1A1918]">{prop.statusNote}</span>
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
                                  className="inline-flex items-center gap-1 text-[#1B365D] hover:underline"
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
              <div className="bg-white border border-[#E5DFD5] p-5 space-y-2">
                <h3 className="text-xs font-mono text-[#5E5A54]">CORE FALSIFIABLE ASSERTION</h3>
                <p className="text-sm text-[#1A1918] leading-relaxed">
                  {dossier.matnAnalysis.coreAssertion}
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD5] p-5 space-y-2">
                <h3 className="text-xs font-mono text-[#14532D]">VERIFIED PRIMARY RECORD</h3>
                <p className="text-sm text-[#1A1918] leading-relaxed">
                  {dossier.matnAnalysis.verifiedRecord}
                </p>
              </div>
            </div>

            {dossier.matnAnalysis.textualDistortions.length > 0 && (
              <div className="bg-white border border-[#E5DFD5] p-5 space-y-2.5">
                <h3 className="text-xs font-mono text-[#991B1B]">
                  TEXTUAL DISTORTIONS &amp; OMISSIONS IDENTIFIED
                </h3>
                <ul className="space-y-2 text-sm text-[#1A1918] list-disc pl-5">
                  {dossier.matnAnalysis.textualDistortions.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-sm text-[#5E5A54] leading-relaxed">
              <strong className="text-[#1A1918] font-medium">Contextual Framing: </strong>
              {dossier.matnAnalysis.contextNotes}
            </p>
          </section>

          {/* Section 02: Interactive Chain of Transmission (Isnad Lineage) */}
          <section className="space-y-5">
            <div className="pb-3 border-b border-[#E5DFD5]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                02. Source-Lineage Chain (Isnad-Inspired Trace)
              </h2>
              <p className="text-sm text-[#5E5A54] mt-1">
                Only evidence-supported relationships are linked. Missing or undocumented
                intermediaries appear explicitly as unknown or broken links.
              </p>
            </div>

            <IsnadChainGraph
              chain={dossier.isnadChain}
              onInvestigateLink={handleInvestigateLink}
              investigatingLinkId={investigatingLinkId}
            />

            {/* Evidentiary Defects ('Ilal) */}
            {dossier.defectsIdentified.length > 0 && (
              <div className="bg-white border border-[#E5DFD5] p-6 space-y-4">
                <h3 className="text-xs font-mono text-[#991B1B]">
                  EVIDENTIARY &amp; PROVENANCE DEFECTS (&apos;ILAL) RECORDED
                </h3>
                <div className="divide-y divide-[#E5DFD5]">
                  {dossier.defectsIdentified.map((defect, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold text-[#1A1918] flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#92400E] shrink-0" />
                          <span>{defect.term}</span>
                        </span>
                        <span className="text-xs font-mono text-[#5E5A54] shrink-0">
                          Severity: {defect.severity}
                        </span>
                      </div>
                      <p className="text-sm text-[#5E5A54] leading-relaxed pl-6">
                        {defect.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Section 03: Transparent Source Credibility Assessment Matrix */}
          <section className="space-y-5">
            <div className="pb-3 border-b border-[#E5DFD5] space-y-1.5">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                03. Transparent Source Credibility Assessment
              </h2>
              <p className="text-sm text-[#5E5A54]">
                Composite weighting: Independence 20% · Precision 25% · Primary Access 25% ·
                Transparency 15% · Corroboration 15%. Select any source row to inspect the
                evidentiary rationale behind each score.
              </p>
            </div>

            <div className="bg-white border border-[#E5DFD5] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5DFD5] bg-[#FBF9F5] text-xs font-mono text-[#5E5A54]">
                    <th className="py-3 px-4 font-medium">Source &amp; Classification</th>
                    <th className="py-3 px-2.5 font-medium text-right">Indep.</th>
                    <th className="py-3 px-2.5 font-medium text-right">Prec.</th>
                    <th className="py-3 px-2.5 font-medium text-right">Access</th>
                    <th className="py-3 px-2.5 font-medium text-right">Transp.</th>
                    <th className="py-3 px-2.5 font-medium text-right">Corrob.</th>
                    <th className="py-3 px-4 font-medium text-right">Composite</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD5] text-sm">
                  {dossier.sourceAssessments.map((src) => {
                    const composite = computeCompositeCredibility(src);
                    const safeUrl = isSafeHttpUrl(src.url);
                    const isExpanded = expandedSourceId === src.id;
                    const urlMeta =
                      URL_STATUS_META[src.urlStatus ?? (safeUrl ? "verified_citation" : "none")];

                    return (
                      <React.Fragment key={src.id}>
                        <tr className="hover:bg-[#FBF9F5]/70 transition-colors">
                          <td className="py-4 px-4 align-top max-w-xs">
                            <div className="font-medium text-[#1A1918]">
                              {safeUrl ? (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 hover:text-[#1B365D] hover:underline"
                                >
                                  <span>{src.name}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              ) : (
                                src.name
                              )}
                            </div>
                            <div className="mt-1 text-xs text-[#5E5A54]">
                              {src.sourceType} · Stance:{" "}
                              <span className="font-medium text-[#1A1918]">{src.stance}</span>
                            </div>
                            <div className={`mt-0.5 text-[11px] ${urlMeta.inkClass}`}>
                              {urlMeta.label}
                            </div>
                            <p className="mt-1.5 text-xs text-[#5E5A54] leading-relaxed">
                              {src.notes}
                            </p>
                            <button
                              type="button"
                              onClick={() => setExpandedSourceId(isExpanded ? null : src.id)}
                              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#1B365D] hover:underline no-print"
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
                          <td className="py-4 px-2.5 text-right font-mono text-xs tabular-nums text-[#1A1918] align-top">
                            {src.independence}
                          </td>
                          <td className="py-4 px-2.5 text-right font-mono text-xs tabular-nums text-[#1A1918] align-top">
                            {src.precision}
                          </td>
                          <td className="py-4 px-2.5 text-right font-mono text-xs tabular-nums text-[#1A1918] align-top">
                            {src.primaryAccess}
                          </td>
                          <td className="py-4 px-2.5 text-right font-mono text-xs tabular-nums text-[#1A1918] align-top">
                            {src.transparency}
                          </td>
                          <td className="py-4 px-2.5 text-right font-mono text-xs tabular-nums text-[#1A1918] align-top">
                            {src.corroboration}
                          </td>
                          <td className="py-4 px-4 text-right font-mono text-sm font-medium tabular-nums text-[#1B365D] align-top">
                            {composite}/100
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#FBF9F5]">
                            <td colSpan={7} className="px-5 py-4 text-xs">
                              <p className="font-mono text-[11px] text-[#5E5A54] mb-3">
                                EVIDENTIARY BASIS FOR {src.name.toUpperCase()}
                              </p>
                              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                  <dt className="font-semibold text-[#1A1918]">
                                    Independence (20%) · {src.independence}
                                  </dt>
                                  <dd className="mt-1 text-[#5E5A54] leading-relaxed">
                                    {src.criteriaBasis?.independence ||
                                      "Assessed from source institutional type, funding independence, and mandate."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#1A1918]">
                                    Precision (25%) · {src.precision}
                                  </dt>
                                  <dd className="mt-1 text-[#5E5A54] leading-relaxed">
                                    {src.criteriaBasis?.precision ||
                                      "Assessed from specificity of dates, figures, and attribution accuracy."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#1A1918]">
                                    Primary Access (25%) · {src.primaryAccess}
                                  </dt>
                                  <dd className="mt-1 text-[#5E5A54] leading-relaxed">
                                    {src.criteriaBasis?.primaryAccess ||
                                      "Assessed from direct proximity to original records or datasets."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#1A1918]">
                                    Transparency (15%) · {src.transparency}
                                  </dt>
                                  <dd className="mt-1 text-[#5E5A54] leading-relaxed">
                                    {src.criteriaBasis?.transparency ||
                                      "Assessed from visible citations, methodology notes, and author naming."}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-semibold text-[#1A1918]">
                                    Corroboration (15%) · {src.corroboration}
                                  </dt>
                                  <dd className="mt-1 text-[#5E5A54] leading-relaxed">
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
          <section className="space-y-5">
            <div className="pb-3 border-b border-[#E5DFD5]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1918]">
                04. Cross-Checked Evidence (Mutaba&apos;at &amp; Shawahid)
              </h2>
            </div>

            <div className="space-y-4">
              {dossier.evidenceCrossChecks.map((ev) => {
                const kindMeta = evidenceKindMeta[ev.kind] ?? evidenceKindMeta.context;
                const safeEvUrl = isSafeHttpUrl(ev.sourceUrl);
                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-[#E5DFD5] p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className={`font-medium ${kindMeta.ink}`}>{kindMeta.label}</span>
                      <div className="flex items-center gap-2 text-[#5E5A54] font-mono tabular-nums">
                        {ev.addedByHuman && (
                          <>
                            <span className="font-sans text-[#1B365D] font-medium">
                              Editor Cross-Check
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{ev.date}</span>
                      </div>
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#1A1918]">
                      {ev.title}
                    </h3>

                    <p className="text-sm text-[#5E5A54] leading-relaxed max-w-prose">
                      {ev.detail}
                    </p>

                    <div className="pt-1 text-xs text-[#5E5A54] flex flex-wrap items-center gap-2">
                      <span>Source:</span>
                      {safeEvUrl && ev.sourceUrl ? (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1B365D] font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <span>{ev.sourceName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[#1A1918] font-medium">{ev.sourceName}</span>
                      )}
                      {ev.urlStatus === "unverified_removed" && (
                        <span className="text-[#92400E] italic">
                          (unverified URL omitted)
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Live Reviewer Follow-Up Cross-Check Bar */}
            <div className="bg-white border border-[#E5DFD5] p-5 space-y-3 no-print">
              <div>
                <h3 className="text-sm font-semibold text-[#1A1918]">
                  Run Targeted Evidence Cross-Check
                </h3>
                <p className="text-xs text-[#5E5A54] mt-0.5">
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
                  placeholder="e.g., Check if any peer-reviewed European cardiology registry published a 2025 citrus study..."
                  aria-label="Targeted evidence cross-check question"
                  className="flex-1 px-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD5] rounded-md text-[#1A1918] placeholder:text-[#8E887E] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isCrossChecking || crossCheckQuery.trim().length < 5}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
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
                <p role="alert" className="text-xs text-[#991B1B]">
                  {crossCheckError}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sticky Margin Governance Rail (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          {/* Human Review Accountability Card */}
          <div className="bg-white border border-[#E5DFD5] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5DFD5]">
              <h2 className="text-xs font-mono text-[#5E5A54]">HUMAN ACCOUNTABILITY</h2>
              <span className={`text-xs font-semibold ${reviewMeta.inkClass}`}>
                {isCertified ? "Human Certified" : "Pending Sign-Off"}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              {dossier.humanReview.editorPortrait && !portraitFailed ? (
                <img
                  src={dossier.humanReview.editorPortrait}
                  alt={dossier.humanReview.assignedEditor}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-12 h-12 rounded-full object-cover border border-[#E5DFD5] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#F3EFE8] border border-[#E5DFD5] flex items-center justify-center text-[#1B365D] shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1A1918] truncate">
                  {dossier.humanReview.assignedEditor}
                </p>
                <p className="text-xs text-[#5E5A54] truncate">
                  {dossier.humanReview.editorTitle}
                </p>
              </div>
            </div>

            {dossier.humanReview.editorialNotes && (
              <div className="p-3.5 bg-[#FBF9F5] border border-[#E5DFD5] text-xs text-[#1A1918] leading-relaxed">
                <span className="block font-mono text-[11px] text-[#5E5A54] mb-1">
                  SIGNED EDITORIAL NOTE
                </span>
                {dossier.humanReview.editorialNotes}
              </div>
            )}

            {/* Verification Checklist Status */}
            <div className="space-y-2 text-xs">
              <p className="font-medium text-[#1A1918]">Editorial Verification Controls</p>
              <ul className="space-y-1.5 text-[#5E5A54]">
                {[
                  {
                    ok: dossier.humanReview.checklist.primarySourceInspected,
                    label: "Primary origin inspected",
                  },
                  {
                    ok: dossier.humanReview.checklist.chainGapsConfirmed,
                    label: "Transmission gaps confirmed",
                  },
                  {
                    ok: dossier.humanReview.checklist.sourceIndependenceAudited,
                    label: "Source independence audited",
                  },
                  {
                    ok: dossier.humanReview.checklist.verbatimQuotesVerified,
                    label: "Verbatim quotes verified",
                  },
                ].map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        c.ok ? "text-[#14532D]" : "text-[#C8BFB1]"
                      }`}
                    />
                    <span className={c.ok ? "text-[#1A1918]" : "text-[#8E887E]"}>
                      {c.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setShowSignOffForm((prev) => !prev)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors no-print"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {showSignOffForm
                  ? "Hide Editorial Review Form"
                  : isCertified
                  ? "Update Editorial Sign-Off"
                  : "Review & Certify Dossier"}
              </span>
            </button>
          </div>

          {/* URL Verification Audit Summary */}
          {dossier.urlValidation && (
            <div className="bg-white border border-[#E5DFD5] p-6 space-y-3">
              <h2 className="text-xs font-mono text-[#5E5A54]">URL CITATION INTEGRITY CHECK</h2>
              <dl className="grid grid-cols-3 gap-3 text-center pt-1">
                <div className="border border-[#E5DFD5] bg-[#FBF9F5] py-2.5 px-2">
                  <dt className="text-[11px] text-[#5E5A54]">Search Verified</dt>
                  <dd className="font-mono text-base font-medium text-[#14532D] tabular-nums">
                    {dossier.urlValidation.verifiedCitationUrls}
                  </dd>
                </div>
                <div className="border border-[#E5DFD5] bg-[#FBF9F5] py-2.5 px-2">
                  <dt className="text-[11px] text-[#5E5A54]">User Refs</dt>
                  <dd className="font-mono text-base font-medium text-[#1B365D] tabular-nums">
                    {dossier.urlValidation.userProvidedUrls}
                  </dd>
                </div>
                <div className="border border-[#E5DFD5] bg-[#FBF9F5] py-2.5 px-2">
                  <dt className="text-[11px] text-[#5E5A54]">Omitted</dt>
                  <dd className="font-mono text-base font-medium text-[#92400E] tabular-nums">
                    {dossier.urlValidation.unverifiedUrlsRemoved}
                  </dd>
                </div>
              </dl>
              <p className="text-[11px] text-[#5E5A54] leading-relaxed">
                Every URL is checked against retrieved search citations or your submitted
                reference. Unsupported URLs are automatically stripped and never shown as verified
                evidence.
              </p>
            </div>
          )}

          {/* Open Human Review Questions */}
          {dossier.humanReviewQuestions.length > 0 && (
            <div className="bg-white border border-[#E5DFD5] p-6 space-y-3">
              <h2 className="text-xs font-mono text-[#5E5A54]">
                EDITOR VERIFICATION PROMPTS
              </h2>
              <ul className="space-y-2.5 text-xs text-[#1A1918] leading-relaxed list-decimal pl-4">
                {dossier.humanReviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Grounded Web Citations */}
          {dossier.groundedCitations.length > 0 && (
            <div className="bg-white border border-[#E5DFD5] p-6 space-y-3">
              <h2 className="text-xs font-mono text-[#5E5A54]">
                GROUNDED WEB CITATIONS ({dossier.groundedCitations.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {dossier.groundedCitations.map((cite, idx) =>
                  isSafeHttpUrl(cite.url) ? (
                    <li key={`${cite.url}-${idx}`} className="truncate">
                      <a
                        href={cite.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#1B365D] hover:underline max-w-full"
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
          <div className="bg-white border border-[#E5DFD5] p-6 space-y-4">
            <h2 className="text-xs font-mono text-[#5E5A54]">
              PUBLIC ACCOUNTABILITY AUDIT TRAIL
            </h2>
            <ol className="space-y-4 divide-y divide-[#E5DFD5]">
              {dossier.auditTrail.map((entry) => (
                <li key={entry.id} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#5E5A54] tabular-nums">
                    <span>{formatTimestamp(entry.timestamp)}</span>
                    <span className={VERDICT_META[entry.verdictAtStep].inkClass}>
                      {VERDICT_META[entry.verdictAtStep].arabicTerm}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#1A1918]">
                    {entry.action} — {entry.actor}
                  </p>
                  <p className="text-xs text-[#5E5A54] leading-relaxed">{entry.rationale}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
};
