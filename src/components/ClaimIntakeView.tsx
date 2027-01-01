import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  AudioLines,
  CheckCircle2,
  FileImage,
  FileVideo,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageCircle,
  Mic,
  Paperclip,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Type,
  Video as VideoIcon,
  X,
} from "lucide-react";
import type { DetectedInputType, SiteSettings, VerificationDossier } from "../types/esanad";
import {
  detectSubmissionInput,
  estimateAttachmentsPayloadBytes,
  formatDuration,
  formatFileSize,
  getDisplayHost,
  MAX_ATTACHMENTS,
  MAX_TOTAL_UPLOAD_PAYLOAD_BYTES,
  prepareAttachment,
  type PreparedAttachment,
} from "../utils/multimodal";
import {
  formatShortDate,
  isSafeHttpUrl,
  REVIEW_STATUS_META,
  VERDICT_META,
} from "../utils/verdictMeta";
import { buildWhatsAppTipUrl } from "../utils/whatsapp";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";

export interface UnifiedVerificationSubmission {
  claim: string;
  sourceUrl: string;
  sourceUrls: string[];
  domain: string;
  detectedInputType: DetectedInputType;
  attachments: PreparedAttachment[];
}

interface ClaimIntakeViewProps {
  dossiers: VerificationDossier[];
  isLoading?: boolean;
  siteSettings?: SiteSettings;
  isVerifying: boolean;
  verificationStageIndex: number;
  errorMessage: string | null;
  onSubmitClaim: (payload: UnifiedVerificationSubmission) => void;
  onSelectDossier: (dossierId: string) => void;
  onViewArchive: () => void;
  onDismissError: () => void;
}

const CLAIM_DOMAINS = [
  "Auto-Detect",
  "Admissions & Exams",
  "Scholarships & Aid",
  "School Policies & Fees",
  "Accreditation & Degrees",
  "Curriculum & Science",
  "Campus Safety & EdTech",
];

function InputTypeIcon({
  type,
  className = "w-3.5 h-3.5",
}: {
  type: DetectedInputType;
  className?: string;
}) {
  switch (type) {
    case "article_url":
      return <Globe className={className} />;
    case "image":
      return <FileImage className={className} />;
    case "video":
      return <FileVideo className={className} />;
    case "audio":
      return <AudioLines className={className} />;
    case "mixed":
      return <Paperclip className={className} />;
    case "text_claim":
    default:
      return <Type className={className} />;
  }
}

export const ClaimIntakeView: React.FC<ClaimIntakeViewProps> = ({
  dossiers,
  isLoading = false,
  siteSettings,
  isVerifying,
  verificationStageIndex,
  errorMessage,
  onSubmitClaim,
  onSelectDossier,
  onViewArchive,
  onDismissError,
}) => {
  const submissionsPaused = siteSettings ? !siteSettings.submissionsEnabled : false;
  const { language, t } = useLanguage();
  const secondary = SECONDARY_LABELS[language];
  const [inputText, setInputText] = useState("");
  const [explicitUrls, setExplicitUrls] = useState<string[]>([]);
  const [urlDrawerOpen, setUrlDrawerOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<PreparedAttachment[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [domain, setDomain] = useState("Auto-Detect");
  const [activeSubmissionPreview, setActiveSubmissionPreview] = useState<{
    text: string;
    urls: string[];
    attachments: PreparedAttachment[];
    type: DetectedInputType;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const anyFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-resize composer textarea cleanly like ChatGPT
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 84), 240)}px`;
  }, [inputText]);

  useEffect(() => {
    if (urlDrawerOpen) {
      urlInputRef.current?.focus();
    }
  }, [urlDrawerOpen]);

  // Clear preview once verification finishes
  useEffect(() => {
    if (!isVerifying) {
      setActiveSubmissionPreview(null);
    }
  }, [isVerifying]);

  const detection = useMemo(
    () => detectSubmissionInput(inputText, explicitUrls, attachments),
    [inputText, explicitUrls, attachments]
  );

  const hasAnyInput =
    detection.hasMeaningfulText ||
    detection.allUrls.length > 0 ||
    attachments.length > 0;

  const canSubmit = hasAnyInput && !isVerifying && !isProcessingFiles && !submissionsPaused;

  const summaryDetails = useMemo(() => {
    const parts: string[] = [];
    if (detection.hasMeaningfulText) parts.push("Text");
    if (detection.counts.urls > 0) {
      parts.push(`${detection.counts.urls} link${detection.counts.urls === 1 ? "" : "s"}`);
    }
    if (detection.counts.images > 0) {
      parts.push(`${detection.counts.images} image${detection.counts.images === 1 ? "" : "s"}`);
    }
    if (detection.counts.videos > 0) {
      parts.push(`${detection.counts.videos} video${detection.counts.videos === 1 ? "" : "s"}`);
    }
    if (detection.counts.audio > 0) {
      parts.push(`${detection.counts.audio} audio`);
    }
    return parts.join(" + ");
  }, [detection]);

  const ingestFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setUploadError(null);
    onDismissError();

    if (attachments.length + incoming.length > MAX_ATTACHMENTS) {
      setUploadError(`You can attach up to ${MAX_ATTACHMENTS} files per verification case.`);
      return;
    }

    setIsProcessingFiles(true);
    try {
      const prepared: PreparedAttachment[] = [];
      for (const file of incoming) {
        const item = await prepareAttachment(file);
        prepared.push(item);
      }

      const nextList = [...attachments, ...prepared];
      const estimatedBytes = estimateAttachmentsPayloadBytes(nextList);
      if (estimatedBytes > MAX_TOTAL_UPLOAD_PAYLOAD_BYTES) {
        setUploadError(
          "Combined media attachments exceed the 3.6 MB upload budget. Remove a file or use a shorter/smaller clip."
        );
        return;
      }

      setAttachments(nextList);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Could not process the selected file."
      );
    } finally {
      setIsProcessingFiles(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void ingestFiles(e.target.files);
    }
    // Reset input value so selecting the same file twice works
    e.target.value = "";
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
    setUploadError(null);
  };

  const handleAddExplicitUrl = () => {
    const candidate = urlDraft.trim();
    if (!candidate) return;
    const normalized = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    if (!isSafeHttpUrl(normalized)) {
      setUrlError("Enter a valid public http(s) website address.");
      return;
    }
    if (detection.allUrls.length >= 4) {
      setUrlError("You can attach up to 4 reference URLs per verification case.");
      return;
    }
    if (!explicitUrls.includes(normalized)) {
      setExplicitUrls((prev) => [...prev, normalized]);
    }
    setUrlDraft("");
    setUrlError(null);
    setUrlDrawerOpen(false);
    onDismissError();
  };

  const handleRemoveExplicitUrl = (url: string) => {
    setExplicitUrls((prev) => prev.filter((item) => item !== url));
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      void ingestFiles(pastedFiles);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      void ingestFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;

    const trimmedText = inputText.trim();
    const allUrls = detection.allUrls;

    // Warn cleanly if user attached ONLY an oversized audio file with no readable evidence
    const hasReadableMedia = attachments.some(
      (a) => a.frameDataUrls.length > 0 || Boolean(a.audioBase64)
    );
    if (!detection.hasMeaningfulText && allUrls.length === 0 && !hasReadableMedia) {
      setUploadError(
        attachments[0]?.clientNote ||
          "Attached media could not be read directly. Add a brief claim, link, or transcript before submitting."
      );
      return;
    }

    setUploadError(null);
    setActiveSubmissionPreview({
      text: trimmedText,
      urls: allUrls,
      attachments,
      type: detection.type,
    });

    onSubmitClaim({
      claim: trimmedText,
      sourceUrl: allUrls[0] || "",
      sourceUrls: allUrls,
      domain: domain === "Auto-Detect" ? "" : domain,
      detectedInputType: detection.type,
      attachments,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const publicDossiers = useMemo(
    () => dossiers.filter((d) => (d.visibility ?? "public") === "public"),
    [dossiers]
  );
  const recentDossiers = useMemo(() => {
    return [...dossiers]
      .sort((a, b) => {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
        return (b.submittedAt || "").localeCompare(a.submittedAt || "");
      })
      .slice(0, 3);
  }, [dossiers]);
  const certifiedCount = publicDossiers.filter(
    (d) => REVIEW_STATUS_META[d.humanReview.status].isHumanCertified
  ).length;
  const pendingCount = publicDossiers.filter(
    (d) => !REVIEW_STATUS_META[d.humanReview.status].isHumanCertified
  ).length;

  const progressStages = t.intake.stages[activeSubmissionPreview?.type ?? detection.type];

  // URLs inserted manually vs detected inline (so inline URLs are also visible softly)
  const inlineOnlyUrls = detection.allUrls.filter((u) => !explicitUrls.includes(u));

  return (
    <div className="space-y-14 pb-8">
      {/* Hidden multi-modality file inputs wired to toolbar icons inside the unified container */}
      <input
        ref={anyFileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*,.aac,.m4a,.m4b,.m4r,.mp3,.wav,.ogg,.oga,.opus,.flac,.webm,.mpeg,.mpga,.amr,.3gp,.3gpp,.wma,.caf,.aiff,.aif,.spx"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
      <input
        ref={imageFileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
      <input
        ref={videoFileInputRef}
        type="file"
        multiple
        accept="video/mp4,video/webm,video/quicktime"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
      <input
        ref={audioFileInputRef}
        type="file"
        multiple
        accept="audio/*,.aac,.m4a,.m4b,.m4r,.mp3,.wav,.ogg,.oga,.opus,.flac,.webm,.mpeg,.mpga,.amr,.3gp,.3gpp,.wma,.caf,.aiff,.aif,.spx"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Centered Unified Multimodal Verification Hero */}
      <section className="relative bg-gradient-to-b from-[#0B1E59] via-[#102975] to-[#1436A0] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#FFFFFF_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 right-1/4 w-[28rem] h-[28rem] rounded-full bg-[#EA580C]/16 blur-3xl pointer-events-none"
        />

        <div className="relative max-w-4xl mx-auto px-5 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 flex flex-col items-center text-center">
          {/* Quiet Brand Desk Label */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm text-white/85 mb-4">
            <span className="font-semibold tracking-tight text-white">
              {t.intake.eyebrow}
            </span>
            <span aria-hidden="true" className="text-[#FB923C]">
              ·
            </span>
            <span className="font-serif italic text-white/80">
              {t.intake.tagline}
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-white leading-[1.08] tracking-tight max-w-3xl">
            {t.intake.heading}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
            {t.intake.subheading}
          </p>

          {/* THE SINGLE CENTRAL UNIFIED INPUT CONTAINER */}
          <div
            className="mt-9 w-full max-w-3xl text-start"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <form
              onSubmit={handleSubmit}
              className={`relative rounded-2xl bg-white text-[#0F172A] shadow-[0_28px_70px_-24px_rgba(4,12,40,0.62)] transition-all duration-200 ${
                isDragging
                  ? "ring-2 ring-[#EA580C] bg-[#FFF9F5]"
                  : "ring-1 ring-[#DCE3EF]/70 focus-within:ring-2 focus-within:ring-[#EA580C]"
              }`}
            >
              {/* Drag & Drop Overlay */}
              {isDragging && (
                <div className="absolute inset-0 z-20 rounded-2xl bg-[#FFF4EC]/95 border-2 border-dashed border-[#EA580C] flex flex-col items-center justify-center gap-2 pointer-events-none">
                  <Paperclip className="w-6 h-6 text-[#EA580C]" />
                  <p className="text-sm font-semibold text-[#0B1E59]">
                    {t.intake.dropTitle}
                  </p>
                  <p className="text-xs text-[#4C5B73]">
                    {t.intake.dropSubtitle}
                  </p>
                </div>
              )}

              {/* Removable Attachment Previews & Link Chips (Inside the Same Container) */}
              {(attachments.length > 0 || explicitUrls.length > 0 || inlineOnlyUrls.length > 0) && (
                <div className="px-4 sm:px-5 pt-4 pb-1 flex flex-wrap gap-2.5 border-b border-[#EDF1F8]">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="group relative inline-flex items-center gap-2.5 max-w-full rounded-xl bg-[#F6F8FC] border border-[#DCE3EF] p-1.5 pe-2.5"
                    >
                      {att.previewDataUrl ? (
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#EDF1F8] shrink-0">
                          <img
                            src={att.previewDataUrl}
                            alt={`Preview of ${att.name}`}
                            className="w-full h-full object-cover"
                          />
                          {att.kind === "video" && (
                            <div className="absolute inset-0 bg-[#0B1E59]/35 flex items-center justify-center">
                              <VideoIcon className="w-3.5 h-3.5 text-white" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#EDF1F8] text-[#1436A0] flex items-center justify-center shrink-0">
                          {att.kind === "audio" ? (
                            <AudioLines className="w-5 h-5" />
                          ) : att.kind === "video" ? (
                            <FileVideo className="w-5 h-5" />
                          ) : (
                            <FileImage className="w-5 h-5" />
                          )}
                        </div>
                      )}

                      <div className="min-w-0 max-w-[175px]">
                        <p className="text-xs font-medium text-[#0F172A] truncate">
                          {att.name}
                        </p>
                        <p className="text-[11px] text-[#4C5B73] tabular-nums truncate">
                          {att.kind === "video" && att.frameCount
                            ? `${att.frameCount} frames`
                            : att.kind === "audio" && !att.audioBase64
                            ? "Exceeds 2.8 MB inline"
                            : att.kind.charAt(0).toUpperCase() + att.kind.slice(1)}
                          {att.durationSec ? ` · ${formatDuration(att.durationSec)}` : ""}
                          {` · ${formatFileSize(att.sizeBytes)}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        aria-label={`Remove ${att.name}`}
                        className="w-8 h-8 sm:w-6 sm:h-6 rounded-full inline-flex items-center justify-center text-[#4C5B73] hover:text-[#B91C1C] hover:bg-white transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {explicitUrls.map((url) => (
                    <div
                      key={url}
                      className="inline-flex items-center gap-2 max-w-[260px] rounded-xl bg-[#EDF1F8] border border-[#DCE3EF] px-3 py-2 text-xs text-[#0B1E59]"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#1436A0] shrink-0" />
                      <span className="truncate font-medium" title={url}>
                        {getDisplayHost(url)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExplicitUrl(url)}
                        aria-label={`Remove link ${url}`}
                        className="text-[#4C5B73] hover:text-[#B91C1C] transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {inlineOnlyUrls.map((url) => (
                    <div
                      key={url}
                      className="inline-flex items-center gap-1.5 max-w-[260px] rounded-xl bg-[#F6F8FC] border border-[#DCE3EF] px-2.5 py-1.5 text-[11px] text-[#4C5B73]"
                    >
                      <Link2 className="w-3 h-3 text-[#1436A0] shrink-0" />
                      <span className="truncate" title={url}>
                        {t.intake.detectedLinkPrefix}: {getDisplayHost(url)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Primary Central Input Textarea */}
              <div className="px-4 sm:px-5 pt-4 pb-2">
                <label htmlFor="unified-claim-input" className="sr-only">
                  {t.intake.heading}
                </label>
                <textarea
                  ref={textareaRef}
                  id="unified-claim-input"
                  rows={3}
                  maxLength={4000}
                  value={inputText}
                  disabled={isVerifying}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    if (errorMessage) onDismissError();
                  }}
                  onPaste={handlePaste}
                  onKeyDown={handleKeyDown}
                  placeholder={t.intake.placeholder}
                  className="w-full text-[15px] sm:text-base text-[#0F172A] placeholder:text-[#55657E] bg-transparent border-0 focus:outline-none focus:ring-0 resize-none leading-relaxed min-h-[84px]"
                />
              </div>

              {/* Inline Reference URL Entry Bar (Toggled by Toolbar URL Icon) */}
              {urlDrawerOpen && (
                <div className="mx-4 sm:mx-5 mb-3 p-2.5 rounded-xl bg-[#F6F8FC] border border-[#DCE3EF] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-[#1436A0] shrink-0 ms-1" />
                    <input
                      ref={urlInputRef}
                      type="url"
                      value={urlDraft}
                      onChange={(e) => {
                        setUrlDraft(e.target.value);
                        if (urlError) setUrlError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddExplicitUrl();
                        } else if (e.key === "Escape") {
                          setUrlDrawerOpen(false);
                          setUrlError(null);
                        }
                      }}
                      placeholder={t.intake.urlPlaceholder}
                      className="flex-1 min-w-0 bg-transparent text-sm text-[#0F172A] placeholder:text-[#55657E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddExplicitUrl}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1436A0] hover:bg-[#0E287A] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.intake.addUrl}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUrlDrawerOpen(false);
                        setUrlError(null);
                      }}
                      aria-label={t.nav.closeMenu}
                      className="p-1.5 text-[#4C5B73] hover:text-[#0F172A] rounded-lg transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {urlError && (
                    <p className="text-xs text-[#B91C1C] ps-6">{urlError}</p>
                  )}
                </div>
              )}

              {/* Subtle Live Upload / Validation Feedback Inside Container */}
              {(isProcessingFiles || uploadError) && (
                <div className="px-4 sm:px-5 pb-2">
                  {isProcessingFiles ? (
                    <div className="flex items-center gap-2 text-xs text-[#1436A0] py-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                      <span>{t.intake.processingFiles}</span>
                    </div>
                  ) : (
                    uploadError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-lg bg-[#B91C1C]/[0.05] border border-[#B91C1C]/20 px-3 py-2 text-xs text-[#B91C1C]"
                      >
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span className="leading-relaxed">{uploadError}</span>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Unified Input Toolbar */}
              <div className="px-3 sm:px-4 py-2.5 border-t border-[#EDF1F8] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 sm:gap-1" role="toolbar" aria-label={t.intake.eyebrow}>
                  <button
                    type="button"
                    disabled={isVerifying || isProcessingFiles}
                    onClick={() => anyFileInputRef.current?.click()}
                    title={t.intake.attachTitle}
                    aria-label={t.intake.attachTitle}
                    className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg text-[#4C5B73] hover:text-[#1436A0] hover:bg-[#EDF1F8] disabled:opacity-45 transition-colors"
                  >
                    <Paperclip className="w-[18px] h-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={isVerifying || isProcessingFiles}
                    onClick={() => imageFileInputRef.current?.click()}
                    title={t.intake.imageTitle}
                    aria-label={t.intake.imageTitle}
                    className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg text-[#4C5B73] hover:text-[#1436A0] hover:bg-[#EDF1F8] disabled:opacity-45 transition-colors"
                  >
                    <ImageIcon className="w-[18px] h-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={isVerifying || isProcessingFiles}
                    onClick={() => videoFileInputRef.current?.click()}
                    title={t.intake.videoTitle}
                    aria-label={t.intake.videoTitle}
                    className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg text-[#4C5B73] hover:text-[#1436A0] hover:bg-[#EDF1F8] disabled:opacity-45 transition-colors"
                  >
                    <VideoIcon className="w-[18px] h-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={isVerifying || isProcessingFiles}
                    onClick={() => audioFileInputRef.current?.click()}
                    title={t.intake.audioTitle}
                    aria-label={t.intake.audioTitle}
                    className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg text-[#4C5B73] hover:text-[#1436A0] hover:bg-[#EDF1F8] disabled:opacity-45 transition-colors"
                  >
                    <Mic className="w-[18px] h-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={isVerifying}
                    onClick={() => setUrlDrawerOpen((prev) => !prev)}
                    title={t.intake.urlTitle}
                    aria-label={t.intake.urlTitle}
                    aria-expanded={urlDrawerOpen}
                    className={`inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg transition-colors disabled:opacity-45 ${
                      urlDrawerOpen
                        ? "text-[#1436A0] bg-[#EDF1F8]"
                        : "text-[#4C5B73] hover:text-[#1436A0] hover:bg-[#EDF1F8]"
                    }`}
                  >
                    <Link2 className="w-[18px] h-[18px]" />
                  </button>
                </div>

                <div className="flex items-center gap-2 ms-auto">
                  <label htmlFor="unified-domain-select" className="sr-only">
                    Subject desk
                  </label>
                  <select
                    id="unified-domain-select"
                    value={domain}
                    disabled={isVerifying}
                    onChange={(e) => setDomain(e.target.value)}
                    className="max-w-[132px] sm:max-w-none text-xs font-medium text-[#4C5B73] bg-transparent hover:text-[#1436A0] px-2 py-2 sm:py-1.5 rounded-lg hover:bg-[#F6F8FC] focus:outline-none focus:ring-1 focus:ring-[#1436A0]/30 transition-colors cursor-pointer truncate"
                  >
                    {CLAIM_DOMAINS.map((item) => (
                      <option key={item} value={item}>
                        {t.domains[item] ?? item}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={!canSubmit}
                    aria-label={isVerifying ? t.intake.verifyingButton : t.intake.verifyButton}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 sm:h-9 sm:px-4 rounded-xl text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] disabled:bg-[#DCE3EF] disabled:text-[#55657E] disabled:cursor-not-allowed shadow-[0_6px_18px_-6px_rgba(234,88,12,0.7)] disabled:shadow-none transition-colors whitespace-nowrap shrink-0"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="hidden sm:inline">{t.intake.verifyingButton}</span>
                      </>
                    ) : (
                      <>
                        <span className="hidden sm:inline">{t.intake.verifyButton}</span>
                        <ArrowUp className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Quiet Unboxed Automatic Input Detection & Counter Line */}
            <div className="mt-3 px-2 flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
              <div className="flex items-center gap-2 min-w-0">
                <InputTypeIcon
                  type={detection.type}
                  className="w-3.5 h-3.5 text-[#FB923C] shrink-0"
                />
                {hasAnyInput ? (
                  <span className="truncate">
                    <span className="text-white font-medium">
                      {t.intake.detectedPrefix}: {t.intake.inputTypeLabels[detection.type].label}
                    </span>
                    {summaryDetails ? ` · ${summaryDetails}` : ""}
                  </span>
                ) : (
                  <span className="truncate">
                    {t.intake.autoDetectHint}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px] text-white/65 tabular-nums shrink-0">
                {inputText.length > 0 && <span>{inputText.length} / 4000</span>}
                <span className="hidden sm:inline font-sans">{t.intake.shortcutHint}</span>
              </div>
            </div>

            {/* Education Sample Claims for Quick Testing */}
            <div className="mt-4 px-2 flex flex-wrap items-center justify-center gap-2 text-xs text-white/80">
              <span className="text-white/60 font-medium">{t.intake.tryLabel}</span>
              {secondary.educationSamples.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={isVerifying}
                  onClick={() => {
                    setInputText(sample.text);
                    if (errorMessage) onDismissError();
                    textareaRef.current?.focus();
                  }}
                  className="px-2.5 py-1 rounded border border-white/20 bg-white/5 hover:bg-white/15 hover:border-white/35 text-white/90 transition-colors disabled:opacity-45"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            {(() => {
              const tipLineUrl = buildWhatsAppTipUrl(siteSettings?.whatsappTipLine);
              if (!tipLineUrl) return null;
              return (
                <div className="mt-3 flex justify-center">
                  <a
                    href={tipLineUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F6A3C]/90 hover:bg-[#0F6A3C] text-white text-xs font-semibold border border-white/20 shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Quick-forward a suspicious rumor to our WhatsApp Tip Line</span>
                  </a>
                </div>
              );
            })()}

            {/* Live Submissions Paused Banner (Controlled from Admin Console) */}
            {submissionsPaused && (
              <div
                role="status"
                className="mt-5 flex items-start gap-3 p-4 rounded-xl bg-[#FFFBEB] text-[#92400E] border border-[#F59E0B]/40 text-xs shadow-sm"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#D97706]" />
                <p className="leading-relaxed">
                  {siteSettings?.maintenanceNotice ||
                    "Public claim submissions are temporarily paused for scheduled editorial review."}
                </p>
              </div>
            )}

            {/* Honest Error Feedback */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 p-4 rounded-xl bg-white text-[#B91C1C] border border-[#B91C1C]/35 shadow-lg text-sm"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="space-y-1 flex-1 min-w-0">
                  <p className="font-semibold">{t.intake.errorHeading}</p>
                  <p className="text-xs leading-relaxed text-[#7F1D1D]">{errorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label="Dismiss error"
                  className="text-[#7F1D1D] hover:text-[#B91C1C] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Live Multi-Stage Submission Progress Case Card */}
      {isVerifying && (
        <section
          aria-live="polite"
          className="max-w-3xl mx-auto px-5 sm:px-6 -mt-6"
        >
          <div className="esanad-card-elevated rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE3EF]">
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 animate-spin text-[#EA580C] shrink-0" />
                <h2 className="text-sm font-semibold text-[#0B1E59]">
                  {t.intake.caseCreatedTitle}
                </h2>
              </div>
              <span className="text-xs text-[#4C5B73]">
                {t.intake.inputTypeLabels[activeSubmissionPreview?.type ?? detection.type].label}
              </span>
            </div>

            {activeSubmissionPreview && (
              <div className="space-y-3 text-xs text-[#4C5B73]">
                {activeSubmissionPreview.text && (
                  <p className="text-sm text-[#0F172A] leading-relaxed line-clamp-3">
                    &ldquo;{activeSubmissionPreview.text}&rdquo;
                  </p>
                )}
                {(activeSubmissionPreview.urls.length > 0 ||
                  activeSubmissionPreview.attachments.length > 0) && (
                  <div className="flex flex-wrap gap-2">
                    {activeSubmissionPreview.urls.map((u) => (
                      <span
                        key={u}
                        className="inline-flex items-center gap-1.5 text-[#1436A0]"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{getDisplayHost(u)}</span>
                      </span>
                    ))}
                    {activeSubmissionPreview.attachments.map((att) => (
                      <span key={att.id} className="inline-flex items-center gap-1.5">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{att.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <ol className="space-y-2.5 text-xs pt-1">
              {progressStages.map((stage, idx) => {
                const done = idx < verificationStageIndex;
                const active = idx === verificationStageIndex;
                return (
                  <li
                    key={stage}
                    className={`flex items-center gap-2.5 ${
                      done
                        ? "text-[#0F6A3C]"
                        : active
                        ? "text-[#0F172A] font-semibold"
                        : "text-[#55657E]"
                    }`}
                  >
                    <span
                      className={`font-mono tabular-nums w-5 ${
                        active ? "text-[#EA580C]" : ""
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span className="flex-1">{stage}</span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  </li>
                );
              })}
            </ol>

            <p className="text-[11px] text-[#4C5B73] pt-3 border-t border-[#DCE3EF]">
              {t.intake.preliminaryNotice}
            </p>
          </div>
        </section>
      )}

      {/* Full-Width Operational Registry Summary Strip */}
      <section aria-label="Archive summary" className="max-w-7xl mx-auto px-6">
        <div className="esanad-card rounded-lg grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
          <div className="p-6">
            <p className="text-xs font-medium text-[#4C5B73]">{t.intake.stats.publishedDossiers}</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-[#1436A0] tabular-nums">
              {publicDossiers.length}
            </p>
          </div>
          <div className="p-6 border-s border-[#DCE3EF]">
            <p className="text-xs font-medium text-[#4C5B73]">{t.intake.stats.humanCertified}</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-[#0F6A3C] tabular-nums">
              {certifiedCount}
            </p>
          </div>
          <div className="p-6 border-t border-[#DCE3EF] lg:border-t-0 lg:border-s">
            <p className="text-xs font-medium text-[#4C5B73]">{t.intake.stats.inReview}</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-[#EA580C] tabular-nums">
              {pendingCount}
            </p>
          </div>
          <div className="p-6 border-t border-s border-[#DCE3EF] lg:border-t-0">
            <p className="text-xs font-medium text-[#4C5B73]">{t.intake.stats.standardLabel}</p>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-[#0B1E59]">
              {t.intake.stats.standardValue}
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step Verification Process */}
      <section aria-label="How ESANAD Check works" className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#DCE3EF] rounded-lg bg-white divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[#DCE3EF]">
          {secondary.howItWorks.map((item) => (
            <div key={item.step} className="p-6 space-y-2">
              <p className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                {item.step}
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                {item.title}
              </h2>
              <p className="text-sm text-[#4C5B73] leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Dossiers Editorial Showcase */}
      <section className="max-w-7xl mx-auto px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#DCE3EF]">
          <div>
            <p className="text-xs font-mono font-medium text-[#EA580C] tracking-wider">
              {t.intake.recent.eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
              {t.intake.recent.heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewArchive}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1436A0] hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.intake.recent.browseArchive}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>

        {isLoading && recentDossiers.length === 0 ? (
          <div
            aria-busy="true"
            aria-label="Loading recent reports"
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="esanad-card rounded-lg p-6 space-y-4 animate-pulse">
                <div className="h-3 w-36 rounded bg-[#EDF1F8]" />
                <div className="h-4 w-44 rounded bg-[#DCE3EF]" />
                <div className="space-y-2">
                  <div className="h-5 w-full rounded bg-[#DCE3EF]" />
                  <div className="h-5 w-4/5 rounded bg-[#DCE3EF]" />
                </div>
                <div className="space-y-1.5 pt-2">
                  <div className="h-3 w-full rounded bg-[#EDF1F8]" />
                  <div className="h-3 w-5/6 rounded bg-[#EDF1F8]" />
                </div>
              </div>
            ))}
          </div>
        ) : recentDossiers.length === 0 ? (
          <div className="esanad-card rounded-lg p-10 text-center space-y-2.5">
            <ShieldCheck className="w-7 h-7 text-[#1436A0] mx-auto" />
            <p className="font-serif text-2xl font-semibold text-[#0B1E59]">
              Archive ready for live submissions
            </p>
            <p className="text-sm text-[#4C5B73] max-w-lg mx-auto leading-relaxed">
              No claims have been published yet. Submit any text claim, link, image, video, or
              audio recording above to generate the first live fact-check report.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentDossiers.map((dossier) => {
              const verdict = VERDICT_META[dossier.verdictGrade];
              const review = REVIEW_STATUS_META[dossier.humanReview.status];
              return (
                <article
                  key={dossier.id}
                  className="esanad-card rounded-lg hover:border-[#1436A0]/45 hover:-translate-y-0.5 transition-all flex flex-col justify-between p-6 space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4C5B73] font-mono tabular-nums">
                      <span className="text-[#1436A0] font-medium">{dossier.accessionNumber}</span>
                      {dossier.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-semibold text-[#EA580C]">Featured</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-sans">{t.domains[dossier.category] ?? dossier.category}</span>
                      {dossier.detectedInputType && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-[#4C5B73]">
                            {t.intake.inputTypeLabels[dossier.detectedInputType].shortLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <div
                      className={`flex items-center gap-1.5 text-xs font-semibold ${verdict.inkClass}`}
                    >
                      {dossier.verdictGrade === "sahih" || dossier.verdictGrade === "hasan" ? (
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                      )}
                      <span>{t.verdictLabels[dossier.verdictGrade]}</span>
                      <span className="text-[#BCC7DC] font-normal" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-normal tabular-nums text-[#4C5B73]">
                        {dossier.confidenceScore}%
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl font-semibold text-[#0F172A] leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectDossier(dossier.id)}
                        className="text-start hover:text-[#1436A0] transition-colors"
                      >
                        {dossier.headline}
                      </button>
                    </h3>

                    <p className="text-sm text-[#4C5B73] leading-relaxed line-clamp-3">
                      {dossier.executiveSummary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#DCE3EF] flex items-center justify-between gap-3 text-xs">
                    <div className="text-[#4C5B73] truncate">
                      <span className={`font-medium ${review.inkClass}`}>
                        {t.reviewStatusLabels[dossier.humanReview.status]}
                      </span>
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
                      className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t.intake.recent.openDossier}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
