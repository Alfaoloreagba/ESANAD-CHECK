import React, { useMemo, useState } from "react";
import { ArrowRight, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import type { VerdictGrade, VerificationDossier } from "../types/esanad";
import {
  deriveJournalisticVerdict,
  formatShortDate,
  JOURNALISTIC_RATING_META,
  REVIEW_STATUS_META,
  VERDICT_META,
} from "../utils/verdictMeta";

interface ArchiveViewProps {
  dossiers: VerificationDossier[];
  onSelectDossier: (dossierId: string) => void;
  onStartNewVerification: () => void;
}

const VERDICT_FILTERS: Array<{ id: "all" | VerdictGrade; label: string }> = [
  { id: "all", label: "All Verdicts" },
  { id: "sahih", label: "Sahih" },
  { id: "hasan", label: "Hasan" },
  { id: "daif", label: "Da'if" },
  { id: "mawdu", label: "Mawdu'" },
  { id: "muallaq", label: "Mu'allaq" },
];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  dossiers,
  onSelectDossier,
  onStartNewVerification,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<"all" | VerdictGrade>("all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "certified" | "needs_review">("all");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (verdictFilter !== "all" && d.verdictGrade !== verdictFilter) return false;
      if (reviewFilter === "certified" && d.humanReview.status !== "certified" && d.humanReview.status !== "amended") {
        return false;
      }
      if (
        reviewFilter === "needs_review" &&
        d.humanReview.status !== "pending_review" &&
        d.humanReview.status !== "in_peer_review"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.headline.toLowerCase().includes(q) ||
        d.claimText.toLowerCase().includes(q) ||
        d.accessionNumber.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.executiveSummary.toLowerCase().includes(q) ||
        d.humanReview.assignedEditor.toLowerCase().includes(q) ||
        (d.claimBreakdown ?? []).some((p) => p.proposition.toLowerCase().includes(q))
      );
    });
  }, [dossiers, searchQuery, verdictFilter, reviewFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 lg:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-[#E5DFD5]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono text-[#5E5A54]">PUBLIC VERIFICATION REGISTRY</p>
          <h1 className="font-serif text-4xl font-semibold text-[#1A1918]">
            Verified Dossier Archive
          </h1>
          <p className="text-sm text-[#5E5A54] leading-relaxed">
            Every submitted claim, traced chain of transmission, source credibility audit, and
            human editorial decision is preserved transparently for public inspection.
          </p>
        </div>

        <div className="font-mono text-xs text-[#5E5A54] tabular-nums">
          Showing {filtered.length} of {dossiers.length} dossiers
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#5E5A54] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by accession ID, claim, headline, or desk..."
            aria-label="Search verification archive"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md text-[#1A1918] placeholder:text-[#8E887E] focus:border-[#1B365D] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Verdict Filter Segmented Control */}
          <div
            role="group"
            aria-label="Filter by Isnad verdict"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE8] rounded-md"
          >
            {VERDICT_FILTERS.map((item) => {
              const active = verdictFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setVerdictFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-white text-[#1A1918] shadow-xs"
                      : "text-[#5E5A54] hover:text-[#1A1918]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filter by human review status"
            value={reviewFilter}
            onChange={(e) =>
              setReviewFilter(e.target.value as "all" | "certified" | "needs_review")
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E5DFD5] rounded-md text-[#1A1918] focus:border-[#1B365D] focus:outline-none"
          >
            <option value="all">All Review States</option>
            <option value="certified">Human Certified / Amended</option>
            <option value="needs_review">Awaiting / In Review</option>
          </select>
        </div>
      </div>

      {/* Archival Catalog List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5DFD5] p-12 text-center space-y-4">
          <p className="font-serif text-2xl text-[#1A1918]">
            No dossiers match your current filters
          </p>
          <p className="text-sm text-[#5E5A54] max-w-md mx-auto">
            Clear your search terms to view the full archival ledger, or submit a new claim for
            live Isnad verification.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setVerdictFilter("all");
                setReviewFilter("all");
              }}
              className="px-4 py-2 text-xs font-medium text-[#1A1918] border border-[#E5DFD5] rounded-md hover:bg-[#F3EFE8] transition-colors"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onStartNewVerification}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors"
            >
              Verify a New Claim
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E5DFD5] divide-y divide-[#E5DFD5]">
          {filtered.map((dossier) => {
            const verdict = VERDICT_META[dossier.verdictGrade];
            const journalistic = deriveJournalisticVerdict(dossier);
            const journalisticMeta =
              JOURNALISTIC_RATING_META[journalistic.rating] ?? JOURNALISTIC_RATING_META.unverified;
            const review = REVIEW_STATUS_META[dossier.humanReview.status];
            return (
              <article
                key={dossier.id}
                className="p-6 hover:bg-[#FBF9F5]/80 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-3 space-y-2">
                  <div className="font-mono text-xs text-[#5E5A54] tabular-nums">
                    {dossier.accessionNumber} · {formatShortDate(dossier.submittedAt)}
                  </div>
                  <div className={`flex items-center gap-1.5 text-sm font-semibold ${journalisticMeta.inkClass}`}>
                    {journalistic.rating === "true" || journalistic.rating === "mostly_true" ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{journalistic.label}</span>
                  </div>
                  <div className="text-xs text-[#5E5A54] font-mono tabular-nums">
                    Provenance: <span className={verdict.inkClass}>{verdict.arabicTerm}</span> · {dossier.confidenceScore}% ·{" "}
                    {dossier.isnadChain.length} nodes
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-2">
                  <div className="text-xs text-[#5E5A54]">
                    {dossier.category}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className={review.inkClass}>{review.label}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1A1918] leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectDossier(dossier.id)}
                      className="text-left hover:text-[#1B365D] transition-colors"
                    >
                      {dossier.headline}
                    </button>
                  </h2>
                  <p className="text-sm text-[#5E5A54] leading-relaxed">
                    {dossier.executiveSummary}
                  </p>
                </div>

                <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-4 h-full">
                  <div className="text-xs text-[#5E5A54] lg:text-right">
                    <div>Editor: {dossier.humanReview.assignedEditor}</div>
                    <div className="mt-0.5 font-mono tabular-nums">
                      {dossier.sourceAssessments.length} sources audited
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDossier(dossier.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Inspect Full Report</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
