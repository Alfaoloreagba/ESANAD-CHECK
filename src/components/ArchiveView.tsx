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
import { useLanguage } from "../i18n/LanguageContext";

interface ArchiveViewProps {
  dossiers: VerificationDossier[];
  onSelectDossier: (dossierId: string) => void;
  onStartNewVerification: () => void;
}

const VERDICT_FILTER_IDS: Array<"all" | VerdictGrade> = [
  "all",
  "sahih",
  "hasan",
  "daif",
  "mawdu",
  "muallaq",
];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  dossiers,
  onSelectDossier,
  onStartNewVerification,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<"all" | VerdictGrade>("all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "certified" | "needs_review">("all");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (verdictFilter !== "all" && d.verdictGrade !== verdictFilter) return false;
      if (
        reviewFilter === "certified" &&
        d.humanReview.status !== "certified" &&
        d.humanReview.status !== "amended"
      ) {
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
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-[#DCE3EF]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono font-medium text-[#EA580C] tracking-wider">
            {t.archive.eyebrow}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#0B1E59]">
            {t.archive.heading}
          </h1>
          <p className="text-sm text-[#4C5B73] leading-relaxed">
            {t.archive.subheading}
          </p>
        </div>

        <div className="font-mono text-xs text-[#4C5B73] tabular-nums">
          {t.archive.showingCount(filtered.length, dossiers.length)}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#4C5B73] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.archive.searchPlaceholder}
            aria-label={t.archive.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2 text-sm bg-white border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#76859E] focus:border-[#1436A0] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Verdict Filter Segmented Control */}
          <div
            role="group"
            aria-label={t.archive.allVerdicts}
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF1F8] rounded-md"
          >
            {VERDICT_FILTER_IDS.map((id) => {
              const active = verdictFilter === id;
              const label =
                id === "all" ? t.archive.allVerdicts : VERDICT_META[id].arabicTerm;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVerdictFilter(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#1436A0] text-white shadow-xs"
                      : "text-[#4C5B73] hover:text-[#0F172A]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <select
            aria-label={t.archive.allReviewStates}
            value={reviewFilter}
            onChange={(e) =>
              setReviewFilter(e.target.value as "all" | "certified" | "needs_review")
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-[#DCE3EF] rounded-md text-[#0F172A] focus:border-[#1436A0] focus:outline-none"
          >
            <option value="all">{t.archive.allReviewStates}</option>
            <option value="certified">{t.archive.certifiedFilter}</option>
            <option value="needs_review">{t.archive.needsReviewFilter}</option>
          </select>
        </div>
      </div>

      {/* Archival Catalog List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE3EF] p-12 text-center space-y-4">
          <p className="font-serif text-2xl text-[#0F172A]">{t.archive.emptyTitle}</p>
          <p className="text-sm text-[#4C5B73] max-w-md mx-auto">{t.archive.emptyBody}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setVerdictFilter("all");
                setReviewFilter("all");
              }}
              className="px-4 py-2 text-xs font-medium text-[#0F172A] border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors"
            >
              {t.archive.resetFilters}
            </button>
            <button
              type="button"
              onClick={onStartNewVerification}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors"
            >
              {t.archive.verifyNew}
            </button>
          </div>
        </div>
      ) : (
        <div className="esanad-card rounded-lg overflow-hidden border-t-[3px] border-t-[#1436A0] divide-y divide-[#DCE3EF]">
          {filtered.map((dossier) => {
            const verdict = VERDICT_META[dossier.verdictGrade];
            const journalistic = deriveJournalisticVerdict(dossier);
            const journalisticMeta =
              JOURNALISTIC_RATING_META[journalistic.rating] ?? JOURNALISTIC_RATING_META.unverified;
            const review = REVIEW_STATUS_META[dossier.humanReview.status];
            return (
              <article
                key={dossier.id}
                className="p-6 hover:bg-[#F6F8FC]/80 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-3 space-y-2">
                  <div className="font-mono text-xs text-[#4C5B73] tabular-nums">
                    {dossier.accessionNumber} · {formatShortDate(dossier.submittedAt)}
                  </div>
                  <div
                    className={`flex items-center gap-1.5 text-sm font-semibold ${journalisticMeta.inkClass}`}
                  >
                    {journalistic.rating === "true" || journalistic.rating === "mostly_true" ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{journalistic.label}</span>
                  </div>
                  <div className="text-xs text-[#4C5B73] font-mono tabular-nums">
                    {t.archive.provenanceLabel}:{" "}
                    <span className={verdict.inkClass}>{verdict.arabicTerm}</span> ·{" "}
                    {dossier.confidenceScore}% · {dossier.isnadChain.length}{" "}
                    {t.archive.nodesLabel}
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-2">
                  <div className="text-xs text-[#4C5B73]">
                    {t.domains[dossier.category] ?? dossier.category}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className={review.inkClass}>
                      {t.reviewStatusLabels[dossier.humanReview.status]}
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#0F172A] leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectDossier(dossier.id)}
                      className="text-start hover:text-[#1436A0] transition-colors"
                    >
                      {dossier.headline}
                    </button>
                  </h2>
                  <p className="text-sm text-[#4C5B73] leading-relaxed">
                    {dossier.executiveSummary}
                  </p>
                </div>

                <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-4 h-full">
                  <div className="text-xs text-[#4C5B73] lg:text-end">
                    <div>
                      {t.archive.editorLabel}: {dossier.humanReview.assignedEditor}
                    </div>
                    <div className="mt-0.5 font-mono tabular-nums">
                      {dossier.sourceAssessments.length} {t.archive.sourcesAudited}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDossier(dossier.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{t.archive.inspectReport}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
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
