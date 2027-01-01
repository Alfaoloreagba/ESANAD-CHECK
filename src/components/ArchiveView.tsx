import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Loader2, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import type { VerdictGrade, VerificationDossier } from "../types/esanad";
import {
  deriveJournalisticVerdict,
  formatShortDate,
  JOURNALISTIC_RATING_META,
  REVIEW_STATUS_META,
  VERDICT_META,
} from "../utils/verdictMeta";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";

const ARCHIVE_PAGE_SIZE = 12;

interface ArchiveViewProps {
  dossiers: VerificationDossier[];
  isLoading?: boolean;
  hasMoreServer?: boolean;
  isLoadingMore?: boolean;
  onLoadMoreServer?: () => Promise<void> | void;
  onSelectDossier: (dossierId: string) => void;
  onStartNewVerification: () => void;
}

const VERDICT_FILTER_IDS: Array<"all" | VerdictGrade> = [
  "all",
  "sahih",
  "hasan",
  "daif",
  "mawdu",
];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  dossiers,
  isLoading = false,
  hasMoreServer = false,
  isLoadingMore = false,
  onLoadMoreServer,
  onSelectDossier,
  onStartNewVerification,
}) => {
  const { language, t } = useLanguage();
  const secondary = SECONDARY_LABELS[language];
  const [searchQuery, setSearchQuery] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<"all" | VerdictGrade>("all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "certified" | "needs_review">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "reviewed" | "confidence">("newest");
  const [visibleCount, setVisibleCount] = useState(ARCHIVE_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(ARCHIVE_PAGE_SIZE);
  }, [searchQuery, verdictFilter, reviewFilter, categoryFilter, sortBy]);

  const availableCategories = useMemo(() => {
    const base = [
      "Admissions & Exams",
      "Scholarships & Aid",
      "School Policies & Fees",
      "Accreditation & Degrees",
      "Curriculum & Science",
      "Campus Safety & EdTech",
    ];
    const extra = Array.from(new Set(dossiers.map((d) => d.category).filter((c) => c && !base.includes(c))));
    return [...base, ...extra];
  }, [dossiers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = dossiers.filter((d) => {
      if (verdictFilter !== "all" && d.verdictGrade !== verdictFilter) return false;
      if (categoryFilter !== "all" && d.category !== categoryFilter) return false;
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

    return [...matches].sort((a, b) => {
      if (sortBy === "confidence") {
        return (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0);
      }
      if (sortBy === "reviewed") {
        const aTime = a.humanReview.reviewedAt || a.submittedAt || "";
        const bTime = b.humanReview.reviewedAt || b.submittedAt || "";
        return bTime.localeCompare(aTime);
      }
      return (b.submittedAt || "").localeCompare(a.submittedAt || "");
    });
  }, [dossiers, searchQuery, verdictFilter, reviewFilter, categoryFilter, sortBy]);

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
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#4C5B73] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.archive.searchPlaceholder}
              aria-label={t.archive.searchPlaceholder}
              className="w-full ps-10 pe-4 py-2 text-sm bg-white border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#55657E] focus:border-[#1436A0] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label={secondary.archive.allCategories}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#DCE3EF] rounded-md text-[#0F172A] focus:border-[#1436A0] focus:outline-none"
            >
              <option value="all">{secondary.archive.allCategories}</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {t.domains[cat] ?? cat}
                </option>
              ))}
            </select>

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

            <select
              aria-label={secondary.archive.sortLabel}
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "newest" | "reviewed" | "confidence")
              }
              className="px-3 py-2 text-xs font-medium bg-white border border-[#DCE3EF] rounded-md text-[#0F172A] focus:border-[#1436A0] focus:outline-none"
            >
              <option value="newest">{secondary.archive.sortNewest}</option>
              <option value="reviewed">{secondary.archive.sortReviewed}</option>
              <option value="confidence">{secondary.archive.sortConfidence}</option>
            </select>
          </div>
        </div>

        {/* Interactive Verdict Filter Segmented Control */}
        <div
          role="group"
          aria-label={t.archive.allVerdicts}
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EDF1F8] rounded-md"
        >
          {VERDICT_FILTER_IDS.map((id) => {
            const active = verdictFilter === id;
            const label =
              id === "all"
                ? t.archive.allVerdicts
                : secondary.verdictShortLabels[id] ?? VERDICT_META[id].fullLabel;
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
      </div>

      {/* Archival Catalog List */}
      {isLoading && dossiers.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Loading verification archive"
          className="esanad-card rounded-lg overflow-hidden border-t-[3px] border-t-[#1436A0] divide-y divide-[#DCE3EF]"
        >
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
              <div className="lg:col-span-3 space-y-2.5">
                <div className="h-3 w-32 rounded bg-[#EDF1F8]" />
                <div className="h-4 w-40 rounded bg-[#DCE3EF]" />
                <div className="h-3 w-36 rounded bg-[#EDF1F8]" />
              </div>
              <div className="lg:col-span-6 space-y-2.5">
                <div className="h-3 w-28 rounded bg-[#EDF1F8]" />
                <div className="h-6 w-4/5 rounded bg-[#DCE3EF]" />
                <div className="h-3.5 w-full rounded bg-[#EDF1F8]" />
                <div className="h-3.5 w-3/4 rounded bg-[#EDF1F8]" />
              </div>
              <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-4">
                <div className="h-3 w-28 rounded bg-[#EDF1F8]" />
                <div className="h-4 w-24 rounded bg-[#DCE3EF]" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE3EF] rounded-lg p-12 text-center space-y-4">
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
        <div className="space-y-6">
          <div className="esanad-card rounded-lg overflow-hidden border-t-[3px] border-t-[#1436A0] divide-y divide-[#DCE3EF]">
            {filtered.slice(0, visibleCount).map((dossier) => {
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

          {(filtered.length > visibleCount || (hasMoreServer && onLoadMoreServer)) && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {filtered.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + ARCHIVE_PAGE_SIZE)}
                  className="px-5 py-2.5 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors"
                >
                  Show More Reports ({filtered.length - visibleCount} remaining)
                </button>
              )}
              {hasMoreServer && onLoadMoreServer && (
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => void onLoadMoreServer()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] disabled:opacity-60 transition-colors"
                >
                  {isLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isLoadingMore ? "Loading older reports…" : "Load Older Reports"}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
