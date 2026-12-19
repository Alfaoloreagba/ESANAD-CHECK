import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardCheck, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";
import type {
  HumanReviewRecord,
  JournalisticRating,
  ReviewStatus,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";
import { EDITORIAL_IMAGES } from "../data/seedDossiers";
import { formatShortDate, REVIEW_STATUS_META, VERDICT_META } from "../utils/verdictMeta";
import { EditorialSignOffPanel } from "./EditorialSignOffPanel";

interface HumanReviewDeskProps {
  dossiers: VerificationDossier[];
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
}

const EDITORIAL_BOARD = [
  {
    name: "Dr. Nadia Al-Mansoor",
    role: "Senior Verification Editor",
    specialty: "Public Policy, Medical Claims & Institutional Archives",
    portrait: EDITORIAL_IMAGES.reviewerNadia,
  },
  {
    name: "Tariq Al-Jazairi",
    role: "Lead Archival Fact-Checker",
    specialty: "Historical Attribution, Classical Manuscripts & Energy Data",
    portrait: EDITORIAL_IMAGES.reviewerTariq,
  },
];

export const HumanReviewDesk: React.FC<HumanReviewDeskProps> = ({
  dossiers,
  onSelectDossier,
  onSaveHumanReview,
}) => {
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
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-[#E5DFD5]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono text-[#5E5A54]">
            EDITORIAL GOVERNANCE · TAWTHIQ ACCOUNTABILITY DESK
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#1A1918]">
            Human Review &amp; Accountability Desk
          </h1>
          <p className="text-sm text-[#5E5A54] leading-relaxed">
            Automated lineage tracing surfaces primary evidence at speed, but no ESANAD Check
            verdict receives public certification until a named human editor inspects the chain,
            confirms primary sources, and signs the permanent audit log.
          </p>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs tabular-nums">
          <div>
            <span className="text-[#5E5A54] block">In Queue</span>
            <span className="text-xl font-medium text-[#92400E]">{pendingQueue.length}</span>
          </div>
          <div className="h-8 w-px bg-[#E5DFD5]" />
          <div>
            <span className="text-[#5E5A54] block">Certified / Amended</span>
            <span className="text-xl font-medium text-[#14532D]">{completedLedger.length}</span>
          </div>
        </div>
      </div>

      {/* Inline Adjudication Panel when an editor opens a dossier for sign-off */}
      {activeAdjudicationDossier && (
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
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD5]">
              <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">
                Awaiting Editorial Sign-Off
              </h2>
              <span className="text-xs font-mono text-[#5E5A54] tabular-nums">
                {pendingQueue.length} open
              </span>
            </div>

            {pendingQueue.length === 0 ? (
              <div className="bg-white border border-[#E5DFD5] p-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#14532D] mx-auto" />
                <p className="font-serif text-xl text-[#1A1918]">
                  Editorial review queue is clear
                </p>
                <p className="text-xs text-[#5E5A54]">
                  All submitted verification dossiers have been reviewed and signed by human
                  editors.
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
                      className="bg-white border border-[#E5DFD5] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-mono text-[#5E5A54] tabular-nums">
                          <span>{dossier.accessionNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{dossier.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(dossier.submittedAt)}</span>
                        </div>
                        <span className={`font-semibold ${review.inkClass}`}>{review.label}</span>
                      </div>

                      <div className="space-y-1.5">
                        <div className={`flex items-center gap-1.5 text-xs font-semibold ${verdict.inkClass}`}>
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>
                            Preliminary AI Grade: {verdict.fullLabel} ({dossier.confidenceScore}%)
                          </span>
                        </div>
                        <h3 className="font-serif text-2xl font-semibold text-[#1A1918] leading-snug">
                          {dossier.headline}
                        </h3>
                        <p className="text-sm text-[#5E5A54] leading-relaxed">
                          {dossier.executiveSummary}
                        </p>
                      </div>

                      {dossier.humanReviewQuestions.length > 0 && (
                        <div className="bg-[#FBF9F5] border border-[#E5DFD5] p-4 space-y-1.5">
                          <p className="text-[11px] font-mono text-[#5E5A54]">
                            OPEN QUESTIONS FOR HUMAN EDITOR
                          </p>
                          <ul className="text-xs text-[#1A1918] space-y-1 list-disc pl-4">
                            {dossier.humanReviewQuestions.map((q, idx) => (
                              <li key={idx}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="pt-3 border-t border-[#E5DFD5] flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectDossier(dossier.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5A54] hover:text-[#1B365D] transition-colors"
                        >
                          <span>Inspect Full Chain &amp; Sources</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdjudicatingId(dossier.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors whitespace-nowrap shrink-0"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Adjudicate &amp; Sign Off</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Certified & Amended Ledger */}
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD5]">
              <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">
                Signed Accountability Log
              </h2>
              <span className="text-xs font-mono text-[#5E5A54] tabular-nums">
                {completedLedger.length} certified
              </span>
            </div>

            <div className="bg-white border border-[#E5DFD5] divide-y divide-[#E5DFD5]">
              {completedLedger.map((dossier) => {
                const verdict = VERDICT_META[dossier.verdictGrade];
                const review = REVIEW_STATUS_META[dossier.humanReview.status];
                return (
                  <div
                    key={dossier.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FBF9F5]/80 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5A54] font-mono tabular-nums">
                        <span>{dossier.accessionNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-sans font-semibold ${verdict.inkClass}`}>
                          {verdict.fullLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-sans ${review.inkClass}`}>{review.label}</span>
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#1A1918] truncate">
                        <button
                          type="button"
                          onClick={() => onSelectDossier(dossier.id)}
                          className="hover:text-[#1B365D] transition-colors text-left"
                        >
                          {dossier.headline}
                        </button>
                      </h3>
                      <p className="text-xs text-[#5E5A54]">
                        Signed by <strong className="text-[#1A1918]">{dossier.humanReview.assignedEditor}</strong>
                        {dossier.humanReview.reviewedAt
                          ? ` on ${formatShortDate(dossier.humanReview.reviewedAt)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAdjudicatingId(dossier.id)}
                        className="text-xs font-medium text-[#5E5A54] hover:text-[#1A1918] whitespace-nowrap"
                      >
                        Re-open
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectDossier(dossier.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
                      >
                        <span>View Dossier</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Editorial Verification Board */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E5DFD5] p-6 space-y-5">
            <div className="pb-3 border-b border-[#E5DFD5]">
              <p className="text-xs font-mono text-[#5E5A54]">EDITORIAL BOARD</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1A1918]">
                Named Accountability
              </h2>
            </div>

            <div className="space-y-5">
              {EDITORIAL_BOARD.map((member) => (
                <div key={member.name} className="flex items-start gap-4">
                  {!failedPortraits[member.name] ? (
                    <img
                      src={member.portrait}
                      alt={`${member.name}, ${member.role}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedPortraits((prev) => ({ ...prev, [member.name]: true }))
                      }
                      className="w-16 h-16 rounded-md object-cover border border-[#E5DFD5] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-md bg-[#F3EFE8] border border-[#E5DFD5] flex items-center justify-center text-[#1B365D] shrink-0">
                      <UserCheck className="w-6 h-6" />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-semibold text-[#1A1918]">{member.name}</h3>
                    <p className="text-xs font-medium text-[#1B365D]">{member.role}</p>
                    <p className="text-xs text-[#5E5A54] leading-relaxed">{member.specialty}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E5DFD5] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1918]">
              <ShieldCheck className="w-4 h-4 text-[#14532D]" />
              <span>Corrections &amp; Override Standard</span>
            </div>
            <p className="text-xs text-[#5E5A54] leading-relaxed">
              When a human reviewer amends an automated Isnad verdict, ESANAD Check preserves both
              the original automated assessment and the editor&apos;s signed rationale in the
              public audit log so readers can trace every judgment transparently.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
