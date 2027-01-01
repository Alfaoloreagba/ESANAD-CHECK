export type VerdictGrade = "sahih" | "hasan" | "daif" | "mawdu";

export type JournalisticRating =
  | "true"
  | "mostly_true"
  | "mixed"
  | "unverified"
  | "mostly_false"
  | "false";

export type LinkContinuity =
  | "muttasil"
  | "munqati"
  | "mudallas"
  | "unverified"
  | "unknown";

export type RatingLevel = "High" | "Moderate" | "Low" | "Unknown";

export type EvidenceUrlStatus =
  | "verified_citation"
  | "user_provided"
  | "unverified_removed"
  | "none";

export type ReviewStatus =
  | "pending_review"
  | "in_peer_review"
  | "certified"
  | "amended";

export interface JournalisticVerdict {
  rating: JournalisticRating;
  label: string;
  rationale: string;
}

export interface ProvenanceAssessment {
  grade: VerdictGrade;
  label: string;
  chainCompleteness: "complete" | "partial" | "incomplete";
  rationale: string;
}

export interface ClaimProposition {
  id: string;
  proposition: string;
  rating: JournalisticRating;
  ratingLabel: string;
  evidenceSummary: string;
  supportingSources: string[];
  verifiedUrls: Array<{
    url: string;
    origin: "verified_citation" | "user_provided";
  }>;
  statusNote?: string;
}

export interface SourceCriteriaBasis {
  independence: string;
  precision: string;
  primaryAccess: string;
  transparency: string;
  corroboration: string;
}

export interface UrlValidationSummary {
  verifiedCitationUrls: number;
  userProvidedUrls: number;
  unverifiedUrlsRemoved: number;
  removedUrlsSample: string[];
}

export interface IsnadLink {
  id: string;
  order: number;
  stage: string;
  transmitter: string;
  role: string;
  date: string;
  locationOrMedium: string;
  linkStatus: LinkContinuity;
  adalahRating: RatingLevel;
  dabtRating: RatingLevel;
  summary: string;
  evidenceBasis?: string;
  relationshipVerified?: boolean;
  citationUrl?: string;
  urlStatus?: EvidenceUrlStatus;
}

export interface SourceAssessment {
  id: string;
  name: string;
  url: string;
  urlStatus?: EvidenceUrlStatus;
  sourceType: string;
  independence: number;
  precision: number;
  primaryAccess: number;
  transparency: number;
  corroboration: number;
  stance: "Corroborates" | "Contextualizes" | "Contradicts" | "Originates";
  notes: string;
  criteriaBasis?: SourceCriteriaBasis;
}

export interface EvidenceCrossCheck {
  id: string;
  kind: "corroboration" | "contradiction" | "context";
  title: string;
  detail: string;
  sourceName: string;
  sourceUrl?: string;
  urlStatus?: EvidenceUrlStatus;
  date: string;
  addedByHuman?: boolean;
}

export interface EvidentiaryDefect {
  term: string;
  severity: "Critical" | "Material" | "Minor";
  explanation: string;
}

export interface MatnAnalysis {
  coreAssertion: string;
  verifiedRecord: string;
  textualDistortions: string[];
  contextNotes: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  rationale: string;
  verdictAtStep: VerdictGrade;
}

export interface HumanReviewRecord {
  status: ReviewStatus;
  assignedEditor: string;
  editorTitle: string;
  editorPortrait?: string;
  reviewedAt?: string;
  editorialNotes?: string;
  verdictOverridden?: boolean;
  originalAiVerdict?: VerdictGrade;
  originalJournalisticRating?: JournalisticRating;
  checklist: {
    primarySourceInspected: boolean;
    chainGapsConfirmed: boolean;
    sourceIndependenceAudited: boolean;
    verbatimQuotesVerified: boolean;
  };
}

export type DetectedInputType =
  | "text_claim"
  | "article_url"
  | "image"
  | "video"
  | "audio"
  | "mixed";

export type AttachmentKind = "image" | "video" | "audio";

export interface SubmittedAttachmentMeta {
  id: string;
  name: string;
  kind: AttachmentKind;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  durationSec?: number;
  frameCount?: number;
  previewDataUrl?: string;
}

export interface UrlExtractionSummary {
  url: string;
  status: "extracted" | "unavailable" | "skipped";
  title?: string;
  publisher?: string;
  author?: string;
  publishedAt?: string;
  excerpt?: string;
  httpStatus?: number;
  reason?: string;
}

export interface MediaAnalysisSummary {
  imagesProcessed: number;
  videoFramesProcessed: number;
  audioFilesSubmitted: number;
  audioTranscribed: boolean;
  visualFindings?: string;
  embeddedText?: string;
  transcript?: string;
  limitations: string[];
}

export interface ExtractedEvidenceSummary {
  urlExtractions: UrlExtractionSummary[];
  mediaAnalysis?: MediaAnalysisSummary;
}

export interface GroundedWebCitation {
  url: string;
  title?: string;
}

export interface EducationContext {
  academicSession?: string;
  officialPortalUrl?: string;
  scamRiskLevel: "none" | "low" | "moderate" | "high";
  redFlags: string[];
  studentSafetyAdvice?: string;
}

export interface VerificationDossier {
  id: string;
  accessionNumber: string;
  submittedAt: string;
  claimText: string;
  submittedSourceUrl?: string;
  submittedUrls?: string[];
  detectedInputType?: DetectedInputType;
  submittedAttachments?: SubmittedAttachmentMeta[];
  extractedEvidence?: ExtractedEvidenceSummary;
  headline: string;
  category: string;
  verdictGrade: VerdictGrade;
  verdictLabel: string;
  confidenceScore: number;
  journalisticVerdict?: JournalisticVerdict;
  provenanceAssessment?: ProvenanceAssessment;
  claimBreakdown?: ClaimProposition[];
  urlValidation?: UrlValidationSummary;
  educationContext?: EducationContext;
  executiveSummary: string;
  matnAnalysis: MatnAnalysis;
  isnadChain: IsnadLink[];
  sourceAssessments: SourceAssessment[];
  evidenceCrossChecks: EvidenceCrossCheck[];
  defectsIdentified: EvidentiaryDefect[];
  humanReviewQuestions: string[];
  groundedCitations: GroundedWebCitation[];
  submittedByUid?: string;
  visibility?: "public" | "hidden";
  featured?: boolean;
  reviewStatus?: ReviewStatus;
  humanReview: HumanReviewRecord;
  auditTrail: AuditLogEntry[];
}

export type AppView =
  | "verify"
  | "archive"
  | "review"
  | "methodology"
  | "admin"
  | "privacy"
  | "terms"
  | "corrections"
  | "transparency";

export type UserRole = "member" | "editor" | "admin" | "super_admin";

export interface AppUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminRoleRecord {
  uid: string;
  role: "editor" | "admin" | "super_admin";
  displayName: string;
  title: string;
  grantedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicEditorProfile {
  uid: string;
  displayName: string;
  title: string;
  specialty?: string;
  role: "editor" | "admin" | "super_admin";
  photoURL?: string;
  updatedAt?: string;
}

export interface SiteSettings {
  announcementEnabled: boolean;
  announcementText: string;
  announcementType: "info" | "warning";
  submissionsEnabled: boolean;
  requireHumanApprovalForPublic: boolean;
  maintenanceNotice: string;
  editorialContactEmail: string;
  whatsappTipLine?: string;
  updatedByUid?: string;
  updatedAt?: string;
}

export interface AdminAuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  targetId: string;
  details: string;
  createdAt?: string;
}

export type CorrectionRequestType = "correction" | "tip" | "right_of_reply";
export type CorrectionRequestStatus = "pending" | "reviewing" | "resolved" | "dismissed";

export interface CorrectionRequestRecord {
  id: string;
  type: CorrectionRequestType;
  status: CorrectionRequestStatus;
  dossierId?: string;
  accessionNumber?: string;
  headline?: string;
  message: string;
  evidenceUrl?: string;
  submitterName?: string;
  submitterContact?: string;
  submittedByUid?: string;
  editorialNote?: string;
  reviewedByName?: string;
  createdAt?: string;
  updatedAt?: string;
}

