import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Link2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { VerificationDossier } from "../types/esanad";
import { EDITORIAL_IMAGES, SAMPLE_CLAIMS_FOR_INTAKE } from "../data/seedDossiers";
import { formatShortDate, REVIEW_STATUS_META, VERDICT_META } from "../utils/verdictMeta";

interface ClaimIntakeViewProps {
  dossiers: VerificationDossier[];
  isVerifying: boolean;
  verificationStageIndex: number;
  errorMessage: string | null;
  onSubmitClaim: (payload: { claim: string; sourceUrl: string; domain: string }) => void;
  onSelectDossier: (dossierId: string) => void;
  onViewArchive: () => void;
  onDismissError: () => void;
}

const VERIFICATION_STAGES = [
  "Breaking statement into independently verifiable propositions",
  "Searching live sources & validating citation URLs",
  "Tracing evidence-only lineage (marking unknown links explicitly)",
  "Drafting preliminary AI dossier for human editorial review",
];

const CLAIM_DOMAINS = [
  "Auto-Detect Domain",
  "Public Policy",
  "Science & Health",
  "Historical & Quotes",
  "Economics & Trade",
  "Media & Viral",
  "Geopolitics",
];

export const ClaimIntakeView: React.FC<ClaimIntakeViewProps> = ({
  dossiers,
  isVerifying,
  verificationStageIndex,
  errorMessage,
  onSubmitClaim,
  onSelectDossier,
  onViewArchive,
  onDismissError,
}) => {
  const [claimText, setClaimText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [domain, setDomain] = useState("Auto-Detect Domain");
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimText.trim() || isVerifying) return;
    onSubmitClaim({
      claim: claimText.trim(),
      sourceUrl: sourceUrl.trim(),
      domain: domain === "Auto-Detect Domain" ? "" : domain,
    });
  };

  const applySample = (sample: (typeof SAMPLE_CLAIMS_FOR_INTAKE)[number]) => {
    setClaimText(sample.claim);
    setSourceUrl(sample.sourceUrl);
    setDomain(sample.domain);
    onDismissError();
  };

  const recentDossiers = dossiers.slice(0, 3);
  const certifiedCount = dossiers.filter(
    (d) => REVIEW_STATUS_META[d.humanReview.status].isHumanCertified
  ).length;
  const pendingCount = dossiers.filter(
    (d) => !REVIEW_STATUS_META[d.humanReview.status].isHumanCertified
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14 space-y-16">
      {/* Editorial Hero Split: Claim Intake Ledger + Archival Focal Plate */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-2.5 gap-y-0.5">
              <span className="text-sm sm:text-base font-bold text-[#1A1918] tracking-tight whitespace-nowrap">
                Fact-Checking Desk
              </span>
              <span aria-hidden="true" className="text-[#C8BFB1] font-light select-none">
                |
              </span>
              <span className="font-serif italic text-xs sm:text-sm font-normal text-[#5E5A54] whitespace-nowrap">
                Isnad-inspired provenance review
              </span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold text-[#1A1918] leading-[1.08] tracking-tight">
              Trace every claim to its primary source.
            </h1>
            <p className="text-base text-[#5E5A54] leading-relaxed max-w-2xl">
              Submit a statement, quote, or link to inspect its chain of transmission, evaluate
              each source&apos;s integrity and precision, and produce a transparent dossier ready
              for human editorial sign-off.
            </p>
          </div>

          {/* Claim Intake Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E5DFD5] p-6 sm:p-7 space-y-5"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="claim-input"
                  className="text-sm font-semibold text-[#1A1918]"
                >
                  Claim, quotation, or viral statement to verify
                </label>
                <span className="text-xs font-mono text-[#5E5A54] tabular-nums">
                  {claimText.length} / 4000
                </span>
              </div>
              <textarea
                id="claim-input"
                rows={4}
                maxLength={4000}
                value={claimText}
                onChange={(e) => {
                  setClaimText(e.target.value);
                  if (errorMessage) onDismissError();
                }}
                placeholder="Paste a headline, attributed quote, statistical assertion, or circulating post to trace its chain of transmission..."
                className="w-full px-4 py-3 text-sm text-[#1A1918] placeholder:text-[#8E887E] bg-[#FBF9F5] border border-[#E5DFD5] rounded-md focus:bg-white focus:border-[#1B365D] focus:outline-none transition-colors resize-y leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-7 space-y-1.5">
                <label
                  htmlFor="source-url-input"
                  className="text-xs font-medium text-[#5E5A54] flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Reference URL (optional)</span>
                </label>
                <input
                  id="source-url-input"
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => {
                    setSourceUrl(e.target.value);
                    if (errorMessage) onDismissError();
                  }}
                  placeholder="https://example.org/original-article"
                  className="w-full px-3.5 py-2.5 text-sm text-[#1A1918] placeholder:text-[#8E887E] bg-[#FBF9F5] border border-[#E5DFD5] rounded-md focus:bg-white focus:border-[#1B365D] focus:outline-none transition-colors"
                />
              </div>

              <div className="sm:col-span-5 space-y-1.5">
                <label
                  htmlFor="domain-select"
                  className="text-xs font-medium text-[#5E5A54] block"
                >
                  Subject desk
                </label>
                <select
                  id="domain-select"
                  value={domain}
                  onChange={(e) => {
                    setDomain(e.target.value);
                    if (errorMessage) onDismissError();
                  }}
                  className="w-full px-3.5 py-2.5 text-sm text-[#1A1918] bg-[#FBF9F5] border border-[#E5DFD5] rounded-md focus:bg-white focus:border-[#1B365D] focus:outline-none transition-colors"
                >
                  {CLAIM_DOMAINS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick-Load Sample Claims */}
            <div className="pt-1 space-y-2">
              <span className="text-xs text-[#5E5A54] block">
                Or test with a documented sample claim:
              </span>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_CLAIMS_FOR_INTAKE.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={isVerifying}
                    onClick={() => applySample(sample)}
                    className="px-3 py-1.5 text-xs font-medium text-[#1A1918] bg-[#F3EFE8] hover:bg-[#E7E0D5] rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Error State */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 border border-[#991B1B]/30 bg-[#991B1B]/[0.04] text-sm text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <p className="font-medium">Verification could not be completed</p>
                  <p className="text-xs leading-relaxed text-[#7F1D1D]">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Live Verification Progress */}
            {isVerifying && (
              <div
                aria-live="polite"
                className="p-4 border border-[#1B365D]/25 bg-[#1B365D]/[0.03] space-y-3"
              >
                <div className="flex items-center gap-2.5 text-sm font-medium text-[#1B365D]">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Running live web-grounded Isnad investigation...</span>
                </div>
                <ol className="space-y-1.5 text-xs">
                  {VERIFICATION_STAGES.map((stage, idx) => {
                    const done = idx < verificationStageIndex;
                    const active = idx === verificationStageIndex;
                    return (
                      <li
                        key={stage}
                        className={`flex items-center gap-2 ${
                          done
                            ? "text-[#14532D]"
                            : active
                            ? "text-[#1A1918] font-medium"
                            : "text-[#8E887E]"
                        }`}
                      >
                        <span className="font-mono tabular-nums w-5">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span>{stage}</span>
                        {done && <CheckCircle2 className="w-3.5 h-3.5 ml-auto shrink-0" />}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E5DFD5]">
              <p className="text-xs text-[#5E5A54]">
                Every generated report enters the Human Review Desk for editorial sign-off.
              </p>
              <button
                type="submit"
                disabled={isVerifying || claimText.trim().length < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <FileSearch className="w-4 h-4" />
                <span>{isVerifying ? "Tracing Lineage..." : "Trace & Verify Claim"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Editorial Archival Plate */}
        <div className="lg:col-span-5 flex flex-col">
          <figure className="flex-1 flex flex-col bg-white border border-[#E5DFD5] p-3">
            <div className="relative flex-1 min-h-[280px] lg:min-h-0 overflow-hidden bg-[#F3EFE8]">
              {!heroImgFailed ? (
                <img
                  src={EDITORIAL_IMAGES.heroArchive}
                  alt="Archival research table with bound dossiers, magnifying loupe, and ink notes under natural morning window light"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EFE8] to-[#E5DFD5]">
                  <ShieldCheck className="w-10 h-10 text-[#1B365D] mb-3" />
                  <p className="font-serif text-xl text-[#1A1918]">
                    ESANAD Primary Source Archive
                  </p>
                  <p className="text-xs text-[#5E5A54] mt-1">
                    Chain-of-transmission verification &amp; editorial governance
                  </p>
                </div>
              )}
            </div>
            <figcaption className="pt-3 px-1 flex items-center justify-between gap-4 text-xs text-[#5E5A54]">
              <span className="font-serif italic">
                Fig. 1 — Archival lineage dossier &amp; primary record desk
              </span>
              <span className="font-mono tabular-nums shrink-0">ESN-2026</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Full-Width Operational Registry Summary Strip (Below Hero Split) */}
      <section
        aria-label="Archive summary"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E5DFD5] divide-y lg:divide-y-0 lg:divide-x divide-[#E5DFD5]"
      >
        <div className="py-5 lg:pr-6">
          <p className="text-xs text-[#5E5A54]">Published Dossiers</p>
          <p className="mt-1 font-mono text-2xl font-medium text-[#1A1918] tabular-nums">
            {dossiers.length}
          </p>
        </div>
        <div className="py-5 pl-6 lg:px-6">
          <p className="text-xs text-[#5E5A54]">Human-Certified Reports</p>
          <p className="mt-1 font-mono text-2xl font-medium text-[#14532D] tabular-nums">
            {certifiedCount}
          </p>
        </div>
        <div className="py-5 lg:px-6">
          <p className="text-xs text-[#5E5A54]">In Editorial Review</p>
          <p className="mt-1 font-mono text-2xl font-medium text-[#92400E] tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="py-5 pl-6">
          <p className="text-xs text-[#5E5A54]">Verification Standard</p>
          <p className="mt-1 font-serif text-xl font-semibold text-[#1B365D]">
            5-Tier Isnad Scale
          </p>
        </div>
      </section>

      {/* Recent Dossiers Editorial Showcase */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E5DFD5]">
          <div>
            <p className="text-xs font-mono text-[#5E5A54]">RECENT VERIFICATION DOSSIERS</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1A1918]">
              Inspect audited chains of transmission
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewArchive}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Browse Full Archive</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recentDossiers.map((dossier) => {
            const verdict = VERDICT_META[dossier.verdictGrade];
            const review = REVIEW_STATUS_META[dossier.humanReview.status];
            return (
              <article
                key={dossier.id}
                className="bg-white border border-[#E5DFD5] hover:border-[#1B365D]/45 transition-colors flex flex-col justify-between p-6 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#5E5A54] font-mono tabular-nums">
                    <span>{dossier.accessionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{dossier.category}</span>
                  </div>

                  <div className={`flex items-center gap-1.5 text-xs font-semibold ${verdict.inkClass}`}>
                    {dossier.verdictGrade === "sahih" || dossier.verdictGrade === "hasan" ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{verdict.fullLabel}</span>
                    <span className="text-[#C8BFB1] font-normal" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-normal tabular-nums text-[#5E5A54]">
                      {dossier.confidenceScore}%
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-semibold text-[#1A1918] leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectDossier(dossier.id)}
                      className="text-left hover:text-[#1B365D] transition-colors"
                    >
                      {dossier.headline}
                    </button>
                  </h3>

                  <p className="text-sm text-[#5E5A54] leading-relaxed line-clamp-3">
                    {dossier.executiveSummary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E5DFD5] flex items-center justify-between gap-3 text-xs">
                  <div className="text-[#5E5A54] truncate">
                    <span className={review.inkClass}>{review.label}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatShortDate(dossier.submittedAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDossier(dossier.id)}
                    className="font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
                  >
                    Open Dossier
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
