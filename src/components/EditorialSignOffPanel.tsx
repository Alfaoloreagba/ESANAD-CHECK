import React, { useState } from "react";
import { CheckSquare, ShieldCheck, X } from "lucide-react";
import type {
  HumanReviewRecord,
  JournalisticRating,
  ReviewStatus,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";
import { EDITORIAL_IMAGES } from "../data/seedDossiers";
import {
  deriveJournalisticVerdict,
  JOURNALISTIC_RATING_META,
  VERDICT_META,
} from "../utils/verdictMeta";

interface EditorialSignOffPanelProps {
  dossier: VerificationDossier;
  onSaveReview: (payload: {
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
  onClose: () => void;
}

const BOARD_EDITORS = [
  {
    name: "Dr. Nadia Al-Mansoor",
    title: "Senior Verification Editor",
    portrait: EDITORIAL_IMAGES.reviewerNadia,
  },
  {
    name: "Tariq Al-Jazairi",
    title: "Lead Archival Fact-Checker",
    portrait: EDITORIAL_IMAGES.reviewerTariq,
  },
];

export const EditorialSignOffPanel: React.FC<EditorialSignOffPanelProps> = ({
  dossier,
  onSaveReview,
  onClose,
}) => {
  const [editorName, setEditorName] = useState(
    dossier.humanReview.assignedEditor || BOARD_EDITORS[0].name
  );
  const [editorTitle, setEditorTitle] = useState(
    dossier.humanReview.editorTitle || BOARD_EDITORS[0].title
  );
  const [decision, setDecision] = useState<ReviewStatus>(
    dossier.humanReview.status === "pending_review"
      ? "certified"
      : dossier.humanReview.status
  );
  const currentJournalistic = deriveJournalisticVerdict(dossier);
  const [newVerdictGrade, setNewVerdictGrade] = useState<VerdictGrade>(
    dossier.verdictGrade
  );
  const [newJournalisticRating, setNewJournalisticRating] = useState<JournalisticRating>(
    currentJournalistic.rating
  );
  const [editorialNotes, setEditorialNotes] = useState(
    dossier.humanReview.editorialNotes ?? ""
  );
  const [checklist, setChecklist] = useState<HumanReviewRecord["checklist"]>({
    ...dossier.humanReview.checklist,
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  const isVerdictChanged =
    newVerdictGrade !== dossier.verdictGrade ||
    newJournalisticRating !== currentJournalistic.rating;

  const toggleCheck = (key: keyof HumanReviewRecord["checklist"]) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
    if (validationError) setValidationError(null);
  };

  const handleSelectPresetEditor = (preset: (typeof BOARD_EDITORS)[number]) => {
    setEditorName(preset.name);
    setEditorTitle(preset.title);
    if (validationError) setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorName.trim()) {
      setValidationError("Please enter the reviewing editor's full name for the audit record.");
      return;
    }
    if (editorialNotes.trim().length < 15) {
      setValidationError(
        "Please provide a brief editorial rationale (at least 15 characters) explaining your verification sign-off."
      );
      return;
    }
    if (decision === "certified" || decision === "amended") {
      const completedCount = Object.values(checklist).filter(Boolean).length;
      if (completedCount < 3) {
        setValidationError(
          "To certify or amend and publish a dossier as Human Certified, confirm at least 3 of the 4 primary verification checklist controls."
        );
        return;
      }
    }

    const matchedPreset = BOARD_EDITORS.find((ed) => ed.name === editorName.trim());
    const effectiveDecision: ReviewStatus =
      isVerdictChanged && decision === "certified" ? "amended" : decision;

    onSaveReview({
      dossierId: dossier.id,
      editorName: editorName.trim(),
      editorTitle: editorTitle.trim() || "Verification Editor",
      editorPortrait: matchedPreset?.portrait ?? dossier.humanReview.editorPortrait,
      decision: effectiveDecision,
      newVerdictGrade,
      newJournalisticRating,
      editorialNotes: editorialNotes.trim(),
      checklist,
    });
  };

  return (
    <div className="esanad-card-elevated rounded-lg border-t-[3px] border-t-[#EA580C] p-6 sm:p-7 space-y-6">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCE3EF]">
        <div>
          <p className="text-xs font-mono font-medium text-[#EA580C] tracking-wider">
            HUMAN EDITORIAL GOVERNANCE · {dossier.accessionNumber}
          </p>
          <h3 className="mt-1 font-serif text-2xl font-semibold text-[#0B1E59]">
            Editorial Review &amp; Accountability Sign-Off
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close editorial review panel"
          className="p-1.5 text-[#4C5B73] hover:text-[#0F172A] hover:bg-[#EDF1F8] rounded-md transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Editor Identity */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0F172A]">
              Reviewing Editor Identity
            </span>
            <div className="flex items-center gap-2">
              {BOARD_EDITORS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPresetEditor(preset)}
                  className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${
                    editorName === preset.name
                      ? "bg-[#1436A0] text-white"
                      : "bg-[#EDF1F8] text-[#0F172A] hover:bg-[#E1E8F4]"
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="editor-name" className="block text-xs text-[#4C5B73] mb-1">
                Full Name
              </label>
              <input
                id="editor-name"
                type="text"
                value={editorName}
                onChange={(e) => {
                  setEditorName(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                className="w-full px-3 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="editor-title" className="block text-xs text-[#4C5B73] mb-1">
                Editorial Role
              </label>
              <input
                id="editor-title"
                type="text"
                value={editorTitle}
                onChange={(e) => setEditorTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 4-Point Primary Source Audit Checklist */}
        <fieldset className="space-y-2.5 pt-4 border-t border-[#DCE3EF]">
          <legend className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5 text-[#1436A0]" />
            <span>Human Verification Checklist</span>
          </legend>

          {[
            {
              key: "primarySourceInspected" as const,
              label: "Primary origin (Asl) or archival absence directly inspected",
            },
            {
              key: "chainGapsConfirmed" as const,
              label: "Transmission links and chain ruptures (Inqita') independently confirmed",
            },
            {
              key: "sourceIndependenceAudited" as const,
              label: "Cited authorities audited for independence and conflict of interest",
            },
            {
              key: "verbatimQuotesVerified" as const,
              label: "Direct quotes, dates, and statistical figures matched against source records",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-3 p-2.5 bg-[#F6F8FC] border border-[#DCE3EF]/80 rounded-md cursor-pointer hover:border-[#BCC7DC] transition-colors"
            >
              <input
                type="checkbox"
                checked={checklist[item.key]}
                onChange={() => toggleCheck(item.key)}
                className="mt-0.5 h-4 w-4 accent-[#1436A0] rounded"
              />
              <span className="text-xs text-[#0F172A] leading-relaxed">{item.label}</span>
            </label>
          ))}
        </fieldset>

        {/* Editorial Determination & Optional Dual-Verdict Override */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#DCE3EF]">
          <div>
            <label htmlFor="review-decision" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Editorial Action
            </label>
            <select
              id="review-decision"
              value={decision}
              onChange={(e) => {
                setDecision(e.target.value as ReviewStatus);
                if (validationError) setValidationError(null);
              }}
              className="w-full px-3 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
            >
              <option value="certified">Certify &amp; Publish to Archive</option>
              <option value="amended">Amend Verdict &amp; Certify</option>
              <option value="in_peer_review">Escalate to Secondary Peer Review</option>
              <option value="pending_review">Hold in Review Queue</option>
            </select>
          </div>

          <div>
            <label htmlFor="journalistic-rating" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Journalistic Fact-Check Verdict
            </label>
            <select
              id="journalistic-rating"
              value={newJournalisticRating}
              onChange={(e) => setNewJournalisticRating(e.target.value as JournalisticRating)}
              className="w-full px-3 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
            >
              {(Object.keys(JOURNALISTIC_RATING_META) as JournalisticRating[]).map((rating) => (
                <option key={rating} value={rating}>
                  {JOURNALISTIC_RATING_META[rating].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="verdict-grade" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Provenance Grade (Isnad Rubric)
            </label>
            <select
              id="verdict-grade"
              value={newVerdictGrade}
              onChange={(e) => setNewVerdictGrade(e.target.value as VerdictGrade)}
              className="w-full px-3 py-2 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
            >
              {(Object.keys(VERDICT_META) as VerdictGrade[]).map((grade) => (
                <option key={grade} value={grade}>
                  {VERDICT_META[grade].fullLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isVerdictChanged && (
          <p className="text-xs text-[#1436A0] bg-[#1436A0]/[0.05] border border-[#1436A0]/20 px-3.5 py-2.5">
            Verdict override active:{" "}
            {newJournalisticRating !== currentJournalistic.rating && (
              <>
                factual rating{" "}
                <strong>{currentJournalistic.label}</strong> →{" "}
                <strong>{JOURNALISTIC_RATING_META[newJournalisticRating].label}</strong>
                {newVerdictGrade !== dossier.verdictGrade ? "; " : ". "}
              </>
            )}
            {newVerdictGrade !== dossier.verdictGrade && (
              <>
                provenance grade{" "}
                <strong>{VERDICT_META[dossier.verdictGrade].fullLabel}</strong> →{" "}
                <strong>{VERDICT_META[newVerdictGrade].fullLabel}</strong>.{" "}
              </>
            )}
            The original AI assessment remains transparently logged in the public audit trail.
          </p>
        )}

        {/* Mandatory Editorial Rationale */}
        <div>
          <label htmlFor="editorial-notes" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
            Signed Editorial Rationale (Published in Public Audit Trail)
          </label>
          <textarea
            id="editorial-notes"
            rows={3}
            value={editorialNotes}
            onChange={(e) => {
              setEditorialNotes(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Document which primary records you inspected, why you concur with or amend the AI grade, and any caveats for readers..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#76859E] focus:bg-white focus:border-[#1436A0] focus:outline-none"
          />
        </div>

        {validationError && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {validationError}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#DCE3EF]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#4C5B73] hover:text-[#0F172A] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] shadow-[0_6px_14px_-6px_rgba(234,88,12,0.65)] transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Record Signed Decision</span>
          </button>
        </div>
      </form>
    </div>
  );
};
