import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardCheck, Lock, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";
import type {
  HumanReviewRecord,
  JournalisticRating,
  PublicEditorProfile,
  ReviewStatus,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";
import { useAuth } from "../auth/AuthContext";
import { formatShortDate, REVIEW_STATUS_META, VERDICT_META } from "../utils/verdictMeta";
import { EditorialSignOffPanel } from "./EditorialSignOffPanel";
import { useLanguage } from "../i18n/LanguageContext";

interface HumanReviewDeskProps {
  dossiers: VerificationDossier[];
  editors: PublicEditorProfile[];
  isLoading?: boolean;
  onSelectDossier: (dossierId: string) => void;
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
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
}

export const HumanReviewDesk: React.FC<HumanReviewDeskProps> = ({
  dossiers,
  editors,
  isLoading = false,
  onSelectDossier,
  onSaveHumanReview,
  onOpenAuth,
  onOpenAdmin,
}) => {
  const { t } = useLanguage();
  const { user, isEditorialStaff } = useAuth();
  const [adjudicatingId, setAdjudicatingId] = useState<string | null>(null);
  const [failedPortraits, setFailedPortraits] = useState<Record<string, boolean>>({});

  const pendingQueue = dossiers.filter(
    (d) =>
      d.humanReview.status === "pending_review" ||
      d.humanReview.status === "in_peer_review"
  );
  const completedLedger = dossiers.filter(
    (d) =>
      d.humanReview.status === "certified" || d.humanReview.status === "amended"
  );

  const activeAdjudicationDossier = dossiers.find((d) => d.id === adjudicatingId) ?? null;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 lg:py-12 space-y-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-[#DCE3EF]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono font-medium text-[#EA580C] tracking-wider">
            {t.review.eyebrow}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#0B1E59]">
            {t.review.heading}
          </h1>
          <p className="text-sm text-[#4C5B73] leading-relaxed">
            {t.review.subheading}
          </p>
        </div>

        <div className="esanad-card rounded-lg px-5 py-3.5 flex items-center gap-6 font-mono text-xs tabular-nums">
          <div>
            <span className="text-[#4C5B73] block">{t.review.inQueue}</span>
            <span className="text-2xl font-semibold text-[#EA580C]">{pendingQueue.length}</span>
          </div>
          <div className="h-9 w-px bg-[#DCE3EF]" />
          <div>
            <span className="text-[#4C5B73] block">{t.review.certifiedAmended}</span>
            <span className="text-2xl font-semibold text-[#0F6A3C]">{completedLedger.length}</span>
          </div>
        </div>
      </div>

      {/* Inline Adjudication Panel when verified editorial staff opens a dossier for sign-off */}
      {activeAdjudicationDossier && isEditorialStaff && (
        <section aria-label="Active editorial sign-off">
          <EditorialSignOffPanel
            dossier={activeAdjudicationDossier}
            onSaveReview={(payload) => {
              onSaveHumanReview(payload);
              setAdjudicatingId(null);
            }}
            onClose={() => setAdjudicatingId(null)}
          />
        </section>
      )}

      {/* Active Queue + Editorial Board Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-10">
          {/* Queue Awaiting Review */}
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
                {t.review.awaitingTitle}
              </h2>
              <span className="text-xs font-mono text-[#4C5B73] tabular-nums">
                {pendingQueue.length} {t.review.openCount}
              </span>
            </div>

            {isLoading && dossiers.length === 0 ? (
              <div
                aria-busy="true"
                aria-label="Loading review queue"
                className="space-y-4"
              >
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="esanad-card rounded-lg border-t-[3px] border-t-[#1436A0] p-6 space-y-4 animate-pulse"
                  >
                    <div className="flex justify-between gap-2">
                      <div className="h-3 w-48 rounded bg-[#EDF1F8]" />
                      <div className="h-3 w-24 rounded bg-[#DCE3EF]" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-3.5 w-44 rounded bg-[#EDF1F8]" />
                      <div className="h-6 w-3/4 rounded bg-[#DCE3EF]" />
                      <div className="h-3.5 w-full rounded bg-[#EDF1F8]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pendingQueue.length === 0 ? (
              <div className="bg-white border border-[#DCE3EF] rounded-lg p-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#0F6A3C] mx-auto" />
                <p className="font-serif text-xl text-[#0F172A]">
                  {t.review.queueClearTitle}
                </p>
                <p className="text-xs text-[#4C5B73]">
                  {t.review.queueClearBody}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingQueue.map((dossier) => {
                  const verdict = VERDICT_META[dossier.verdictGrade];
                  const review = REVIEW_STATUS_META[dossier.humanReview.status];
                  return (
                    <article
                      key={dossier.id}
                      className="esanad-card rounded-lg border-t-[3px] border-t-[#1436A0] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-mono text-[#4C5B73] tabular-nums">
                          <span>{dossier.accessionNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{t.domains[dossier.category] ?? dossier.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(dossier.submittedAt)}</span>
                        </div>
                        <span className={`font-semibold ${review.inkClass}`}>
                          {t.reviewStatusLabels[dossier.humanReview.status]}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className={`flex items-center gap-1.5 text-xs font-semibold ${verdict.inkClass}`}>
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>
                            {t.review.preliminaryAiGrade}: {t.verdictLabels[dossier.verdictGrade]} ({dossier.confidenceScore}%)
                          </span>
                        </div>
                        <h3 className="font-serif text-2xl font-semibold text-[#0F172A] leading-snug">
                          {dossier.headline}
                        </h3>
                        <p className="text-sm text-[#4C5B73] leading-relaxed">
                          {dossier.executiveSummary}
                        </p>
                      </div>

                      {dossier.humanReviewQuestions.length > 0 && (
                        <div className="bg-[#F6F8FC] border border-[#DCE3EF] p-4 space-y-1.5">
                          <p className="text-[11px] font-mono text-[#4C5B73]">
                            {t.review.openQuestions}
                          </p>
                          <ul className="text-xs text-[#0F172A] space-y-1 list-disc ps-4">
                            {dossier.humanReviewQuestions.map((q, idx) => (
                              <li key={idx}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="pt-3 border-t border-[#DCE3EF] flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectDossier(dossier.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C5B73] hover:text-[#1436A0] transition-colors"
                        >
                          <span>{t.review.inspectChain}</span>
                          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                        {isEditorialStaff ? (
                          <button
                            type="button"
                            onClick={() => setAdjudicatingId(dossier.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] shadow-[0_6px_14px_-6px_rgba(234,88,12,0.65)] transition-colors whitespace-nowrap shrink-0"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            <span>{t.review.adjudicateSignOff}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={user ? onOpenAdmin : onOpenAuth}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1436A0] bg-[#EDF1F8] rounded-md hover:bg-[#E1E8F4] transition-colors whitespace-nowrap shrink-0"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>{user ? "Staff Role Required" : "Sign In"}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Certified & Amended Ledger */}
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
                {t.review.signedLogTitle}
              </h2>
              <span className="text-xs font-mono text-[#4C5B73] tabular-nums">
                {completedLedger.length} {t.review.certifiedCount}
              </span>
            </div>

            {completedLedger.length === 0 ? (
              <div className="bg-white border border-[#DCE3EF] rounded-lg p-8 text-center text-xs text-[#4C5B73]">
                No reports have been certified yet.
              </div>
            ) : (
              <div className="bg-white border border-[#DCE3EF] divide-y divide-[#DCE3EF]">
                {completedLedger.map((dossier) => {
                  const verdict = VERDICT_META[dossier.verdictGrade];
                  const review = REVIEW_STATUS_META[dossier.humanReview.status];
                  return (
                    <div
                      key={dossier.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F6F8FC]/80 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C5B73] font-mono tabular-nums">
                          <span>{dossier.accessionNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-sans font-semibold ${verdict.inkClass}`}>
                            {t.verdictLabels[dossier.verdictGrade]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-sans ${review.inkClass}`}>
                            {t.reviewStatusLabels[dossier.humanReview.status]}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#0F172A] truncate">
                          <button
                            type="button"
                            onClick={() => onSelectDossier(dossier.id)}
                            className="hover:text-[#1436A0] transition-colors text-start"
                          >
                            {dossier.headline}
                          </button>
                        </h3>
                        <p className="text-xs text-[#4C5B73]">
                          {t.review.signedBy}{" "}
                          <strong className="text-[#0F172A]">{dossier.humanReview.assignedEditor}</strong>
                          {dossier.humanReview.reviewedAt
                            ? ` · ${formatShortDate(dossier.humanReview.reviewedAt)}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {isEditorialStaff && (
                          <button
                            type="button"
                            onClick={() => setAdjudicatingId(dossier.id)}
                            className="text-xs font-medium text-[#4C5B73] hover:text-[#0F172A] whitespace-nowrap"
                          >
                            {t.review.reopen}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectDossier(dossier.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1436A0] hover:underline whitespace-nowrap"
                        >
                          <span>{t.review.viewDossier}</span>
                          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Editorial Verification Board */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#0B1E59] text-white rounded-lg p-6 space-y-5 shadow-[0_14px_34px_-18px_rgba(11,30,89,0.55)]">
            <div className="pb-3 border-b border-white/15">
              <p className="text-xs font-mono font-medium text-[#FB923C] tracking-wider">
                {t.review.editorialBoardEyebrow}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
                {t.review.namedAccountability}
              </h2>
            </div>

            <div className="space-y-5">
              {isLoading && editors.length === 0 ? (
                <div aria-busy="true" className="space-y-4 animate-pulse">
                  {[0, 1].map((idx) => (
                    <div key={idx} className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-md bg-white/10 shrink-0" />
                      <div className="space-y-2 flex-1">
                        <div className="h-3.5 w-32 rounded bg-white/15" />
                        <div className="h-3 w-24 rounded bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : editors.length === 0 ? (
                <div className="space-y-3 text-xs text-white/75 leading-relaxed">
                  <p>
                    No editorial board profiles are registered yet. Appointed editors and
                    administrators appear here automatically once they sign in.
                  </p>
                  <button
                    type="button"
                    onClick={user ? onOpenAdmin : onOpenAuth}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#FB923C]" />
                    <span>{user ? "Open Admin Console" : "Sign In"}</span>
                  </button>
                </div>
              ) : (
                editors.map((member) => (
                  <div key={member.uid} className="flex items-start gap-4">
                    {member.photoURL && !failedPortraits[member.uid] ? (
                      <img
                        src={member.photoURL}
                        alt={`${member.displayName}, ${member.title}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedPortraits((prev) => ({ ...prev, [member.uid]: true }))
                        }
                        className="w-14 h-14 rounded-md object-cover border border-white/20 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-md bg-white/10 border border-white/20 flex items-center justify-center text-[#FB923C] shrink-0">
                        <UserCheck className="w-6 h-6" />
                      </div>
                    )}
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {member.displayName}
                      </h3>
                      <p className="text-xs font-medium text-[#FB923C]">{member.title}</p>
                      {member.specialty && (
                        <p className="text-xs text-white/75 leading-relaxed">
                          {member.specialty}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#DCE3EF] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <ShieldCheck className="w-4 h-4 text-[#0F6A3C]" />
              <span>{t.review.overrideStandardTitle}</span>
            </div>
            <p className="text-xs text-[#4C5B73] leading-relaxed">
              {t.review.overrideStandardBody}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
