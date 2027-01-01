import React, { useState } from "react";
import { CheckCircle2, Flag, Loader2, Send, X } from "lucide-react";
import type { CorrectionRequestType } from "../types/esanad";
import { submitCorrectionRequest } from "../lib/firestoreService";
import { useAuth } from "../auth/AuthContext";

interface CorrectionRequestFormProps {
  mode: "report" | "page";
  dossierId?: string;
  accessionNumber?: string;
  headline?: string;
  onClose?: () => void;
}

const REQUEST_TYPES: Array<{
  id: CorrectionRequestType;
  label: string;
  hint: string;
}> = [
  {
    id: "correction",
    label: "Report an Error",
    hint: "Flag a factual error, outdated link, or newer official circular on a published report.",
  },
  {
    id: "tip",
    label: "Submit a Rumor Tip",
    hint: "Share a viral scholarship, exam notice, or campus claim for our desk to investigate.",
  },
  {
    id: "right_of_reply",
    label: "Right of Reply",
    hint: "Official clarification or dispute from a named institution, exam board, or individual.",
  },
];

export const CorrectionRequestForm: React.FC<CorrectionRequestFormProps> = ({
  mode,
  dossierId,
  accessionNumber,
  headline,
  onClose,
}) => {
  const { user, profile } = useAuth();
  const [type, setType] = useState<CorrectionRequestType>("correction");
  const [refAccession, setRefAccession] = useState(accessionNumber ?? "");
  const [message, setMessage] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [submitterName, setSubmitterName] = useState(profile?.displayName ?? user?.displayName ?? "");
  const [submitterContact, setSubmitterContact] = useState(user?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedTypeMeta = REQUEST_TYPES.find((t) => t.id === type) ?? REQUEST_TYPES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 10) {
      setError("Please describe the correction, tip, or clarification in at least 10 characters.");
      return;
    }

    const trimmedUrl = evidenceUrl.trim();
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setError("Evidence link must start with https:// or http://.");
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitCorrectionRequest({
        type,
        message: trimmedMessage,
        dossierId: mode === "report" ? dossierId : undefined,
        accessionNumber:
          mode === "report" ? accessionNumber : refAccession.trim() || undefined,
        headline: mode === "report" ? headline : undefined,
        evidenceUrl: trimmedUrl || undefined,
        submitterName: submitterName.trim() || undefined,
        submitterContact: submitterContact.trim() || undefined,
        submittedByUid: user?.uid || undefined,
      });
      setSubmittedRef(refId);
      setMessage("");
      setEvidenceUrl("");
      if (mode === "page") setRefAccession("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit your request right now. Please try again or email our desk."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div
        role="status"
        className="rounded-lg border border-[#0F6A3C]/30 bg-[#ECFDF5] p-5 space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#0F6A3C] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0F6A3C]">
                Submitted to the ESANAD Editorial Desk
              </p>
              <p className="text-xs text-[#14532D] leading-relaxed">
                Thank you for helping keep education reporting accurate. Your reference ID is{" "}
                <span className="font-mono font-semibold">{submittedRef}</span>. Our editors
                review every submission against primary records.
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close form"
              className="p-1 text-[#0F6A3C] hover:bg-black/5 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 ps-7">
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className="text-xs font-semibold text-[#0F6A3C] hover:underline"
          >
            Submit another note
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-lg border border-[#DCE3EF] border-t-[3px] border-t-[#EA580C] p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#EA580C] uppercase tracking-wider">
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {mode === "report"
                ? `Flag Report ${accessionNumber || ""}`.trim()
                : "Corrections, Tips & Disputes"}
            </span>
          </div>
          <h3 className="font-serif text-xl font-semibold text-[#0B1E59]">
            {mode === "report"
              ? "Report an error or share newer evidence"
              : "Send a correction, tip, or right of reply"}
          </h3>
          <p className="text-xs text-[#4C5B73] leading-relaxed">
            {selectedTypeMeta.hint} Contact details are kept private and visible only to ESANAD
            editors.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close correction form"
            className="p-1.5 rounded text-[#4C5B73] hover:bg-[#EDF1F8] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {mode === "page" && (
        <div
          role="group"
          aria-label="Submission type"
          className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-[#EDF1F8]"
        >
          {REQUEST_TYPES.map((item) => {
            const active = type === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setType(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                  active
                    ? "bg-[#1436A0] text-white shadow-xs"
                    : "text-[#4C5B73] hover:text-[#0F172A]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {mode === "report" && (
        <div
          role="group"
          aria-label="Report feedback type"
          className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-[#EDF1F8]"
        >
          {(["correction", "right_of_reply"] as CorrectionRequestType[]).map((id) => {
            const item = REQUEST_TYPES.find((t) => t.id === id)!;
            const active = type === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setType(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                  active
                    ? "bg-[#1436A0] text-white shadow-xs"
                    : "text-[#4C5B73] hover:text-[#0F172A]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {mode === "page" && type !== "tip" && (
        <div className="space-y-1">
          <label
            htmlFor="corr-accession"
            className="block text-xs font-semibold text-[#0F172A]"
          >
            Report ID <span className="font-normal text-[#4C5B73]">(optional, e.g. ESN-2026-0001)</span>
          </label>
          <input
            id="corr-accession"
            type="text"
            maxLength={40}
            value={refAccession}
            onChange={(e) => setRefAccession(e.target.value)}
            placeholder="ESN-2026-0001"
            className="w-full sm:max-w-xs h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
          />
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor={`corr-msg-${mode}`} className="block text-xs font-semibold text-[#0F172A]">
          Details <span className="text-[#EA580C]">*</span>
        </label>
        <textarea
          id={`corr-msg-${mode}`}
          required
          minLength={10}
          maxLength={2500}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            type === "tip"
              ? "Paste the rumor, exam notice, scholarship text, or describe where you saw it circulating..."
              : "Specify the statement in question and what official record or newer circular editors should inspect..."
          }
          className="w-full p-3 text-xs sm:text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#55657E] focus:bg-white focus:border-[#1436A0] focus:outline-none"
        />
        <p className="text-[11px] font-mono text-[#55657E] text-end tabular-nums">
          {message.length} / 2500
        </p>
      </div>

      <div className="space-y-1">
        <label htmlFor={`corr-url-${mode}`} className="block text-xs font-semibold text-[#0F172A]">
          Official Evidence / Source Link{" "}
          <span className="font-normal text-[#4C5B73]">(optional)</span>
        </label>
        <input
          id={`corr-url-${mode}`}
          type="url"
          maxLength={1000}
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          placeholder="https://official-ministry-or-university-portal.edu..."
          className="w-full h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] placeholder:text-[#55657E] focus:bg-white focus:border-[#1436A0] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label
            htmlFor={`corr-name-${mode}`}
            className="block text-xs font-semibold text-[#0F172A]"
          >
            Your Name / Role <span className="font-normal text-[#4C5B73]">(optional)</span>
          </label>
          <input
            id={`corr-name-${mode}`}
            type="text"
            maxLength={120}
            value={submitterName}
            onChange={(e) => setSubmitterName(e.target.value)}
            placeholder="Student, Parent, Registrar, Journalist..."
            className="w-full h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`corr-contact-${mode}`}
            className="block text-xs font-semibold text-[#0F172A]"
          >
            Email or Phone <span className="font-normal text-[#4C5B73]">(optional, private)</span>
          </label>
          <input
            id={`corr-contact-${mode}`}
            type="text"
            maxLength={200}
            value={submitterContact}
            onChange={(e) => setSubmitterContact(e.target.value)}
            placeholder="So editors can follow up if needed"
            className="w-full h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-[#55657E]">
          Submissions are private until reviewed by an editor.
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#EA580C] text-white text-xs font-semibold hover:bg-[#C2410C] disabled:opacity-60 transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{submitting ? "Sending..." : "Submit to Editorial Desk"}</span>
        </button>
      </div>
    </form>
  );
};
