import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import type {
  AdminAuditLogEntry,
  AdminRoleRecord,
  AppUserProfile,
  CorrectionRequestRecord,
  CorrectionRequestStatus,
  CorrectionRequestType,
  PublicEditorProfile,
  ReviewStatus,
  SiteSettings,
  UserRole,
  VerdictGrade,
  VerificationDossier,
} from "../types/esanad";
import { db, handleFirestoreError, OperationType } from "./firebase";

export interface CursorPage<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = "esanadmedia@gmail.com";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  announcementEnabled: false,
  announcementText: "",
  announcementType: "info",
  submissionsEnabled: true,
  requireHumanApprovalForPublic: false,
  maintenanceNotice:
    "Public claim submissions are temporarily paused for scheduled editorial review.",
  editorialContactEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  whatsappTipLine: "",
};

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === "object" && !(value instanceof Timestamp)) {
    // Preserve Firestore FieldValue sentinels (e.g. serverTimestamp())
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    }
    return cleaned as T;
  }
  return value;
}

function toIsoString(val: unknown): string | undefined {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return undefined;
}

function makeDocId(prefix: string): string {
  const safeRandom = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${safeRandom}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function sanitizeDossierForFirestore(
  dossier: VerificationDossier,
  submittedByUid: string,
  visibility: "public" | "hidden"
): Record<string, unknown> {
  // Never store base64 preview blobs inside Firestore documents (1MB document cap)
  const lightAttachments = dossier.submittedAttachments?.map((att) => ({
    id: att.id.slice(0, 64),
    name: att.name.slice(0, 120),
    kind: att.kind,
    mimeType: att.mimeType.slice(0, 80),
    sizeBytes: att.sizeBytes,
    width: att.width,
    height: att.height,
    durationSec: att.durationSec,
    frameCount: att.frameCount,
  }));

  const safeDoc: Record<string, unknown> = {
    id: dossier.id.slice(0, 128),
    accessionNumber: dossier.accessionNumber.slice(0, 40),
    submittedAt: dossier.submittedAt.slice(0, 40),
    submittedByUid: submittedByUid.slice(0, 128),
    visibility,
    featured: Boolean(dossier.featured ?? false),
    claimText: dossier.claimText.slice(0, 5000),
    submittedSourceUrl: dossier.submittedSourceUrl?.slice(0, 2048),
    submittedUrls: dossier.submittedUrls?.slice(0, 8),
    detectedInputType: dossier.detectedInputType?.slice(0, 32),
    submittedAttachments: lightAttachments?.slice(0, 5),
    extractedEvidence: dossier.extractedEvidence
      ? {
          urlExtractions: (dossier.extractedEvidence.urlExtractions ?? []).slice(0, 4).map((u) => ({
            ...u,
            excerpt: u.excerpt ? u.excerpt.slice(0, 1200) : undefined,
          })),
          mediaAnalysis: dossier.extractedEvidence.mediaAnalysis
            ? {
                ...dossier.extractedEvidence.mediaAnalysis,
                limitations: (dossier.extractedEvidence.mediaAnalysis.limitations ?? []).slice(0, 10),
              }
            : undefined,
        }
      : undefined,
    headline: (dossier.headline || "Fact-Check Report").slice(0, 300),
    category: (dossier.category || "Admissions & Exams").slice(0, 80),
    verdictGrade: dossier.verdictGrade,
    verdictLabel: (dossier.verdictLabel || "Weak Provenance (Da'if)").slice(0, 160),
    confidenceScore: Math.max(0, Math.min(100, Number(dossier.confidenceScore) || 0)),
    journalisticVerdict: dossier.journalisticVerdict,
    provenanceAssessment: dossier.provenanceAssessment,
    claimBreakdown: dossier.claimBreakdown?.slice(0, 20),
    urlValidation: dossier.urlValidation,
    educationContext: dossier.educationContext
      ? {
          academicSession: dossier.educationContext.academicSession?.slice(0, 60),
          officialPortalUrl: dossier.educationContext.officialPortalUrl?.slice(0, 2048),
          scamRiskLevel: dossier.educationContext.scamRiskLevel,
          redFlags: (dossier.educationContext.redFlags ?? []).slice(0, 6).map((f) => f.slice(0, 260)),
          studentSafetyAdvice: dossier.educationContext.studentSafetyAdvice?.slice(0, 400),
        }
      : undefined,
    executiveSummary: (dossier.executiveSummary || "").slice(0, 4000),
    reviewStatus: dossier.humanReview.status,
    matnAnalysis: dossier.matnAnalysis,
    isnadChain: dossier.isnadChain.slice(0, 40),
    sourceAssessments: dossier.sourceAssessments.slice(0, 40),
    evidenceCrossChecks: dossier.evidenceCrossChecks.slice(0, 60),
    defectsIdentified: dossier.defectsIdentified.slice(0, 40),
    humanReviewQuestions: dossier.humanReviewQuestions.slice(0, 20),
    groundedCitations: dossier.groundedCitations.slice(0, 60),
    humanReview: dossier.humanReview,
    auditTrail: dossier.auditTrail.slice(0, 100),
  };

  return stripUndefined(safeDoc);
}

function normalizeLegacyVerdictGrade(raw: unknown): VerdictGrade {
  if (raw === "sahih" || raw === "hasan" || raw === "daif" || raw === "mawdu") {
    return raw;
  }
  return "daif";
}

function docToDossier(data: Record<string, unknown>, id: string): VerificationDossier {
  const base = data as unknown as VerificationDossier;
  const rawGrade = data.verdictGrade;
  const verdictGrade = normalizeLegacyVerdictGrade(rawGrade);
  const verdictLabel =
    rawGrade === "muallaq" || !base.verdictLabel
      ? "Weak Provenance (Da'if)"
      : base.verdictLabel;

  const provenanceAssessment = base.provenanceAssessment
    ? {
        ...base.provenanceAssessment,
        grade: normalizeLegacyVerdictGrade(base.provenanceAssessment.grade),
        label:
          (base.provenanceAssessment.grade as unknown) === "muallaq"
            ? "Weak Provenance (Da'if)"
            : base.provenanceAssessment.label,
      }
    : undefined;

  const humanReview = base.humanReview
    ? {
        ...base.humanReview,
        originalAiVerdict: base.humanReview.originalAiVerdict
          ? normalizeLegacyVerdictGrade(base.humanReview.originalAiVerdict)
          : undefined,
      }
    : base.humanReview;

  const auditTrail = Array.isArray(base.auditTrail)
    ? base.auditTrail.map((entry) => ({
        ...entry,
        verdictAtStep: normalizeLegacyVerdictGrade(entry.verdictAtStep),
      }))
    : [];

  return {
    ...base,
    id,
    verdictGrade,
    verdictLabel,
    provenanceAssessment,
    humanReview,
    auditTrail,
    submittedByUid: typeof data.submittedByUid === "string" ? data.submittedByUid : undefined,
    visibility: data.visibility === "hidden" ? "hidden" : "public",
    featured: Boolean(data.featured),
    reviewStatus: (data.reviewStatus as ReviewStatus) ?? "pending_review",
  };
}

export async function ensureUserProfileAndRole(
  user: User,
  preferredDisplayName?: string
): Promise<{
  profile: AppUserProfile;
  role: UserRole;
  adminRecord: AdminRoleRecord | null;
}> {
  const userPath = `users/${user.uid}`;
  const adminPath = `admins/${user.uid}`;
  const emailLower = (user.email || "").toLowerCase();
  const isBootstrapped =
    user.emailVerified && emailLower === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();

  const emailPrefix = user.email?.split("@")[0] || "ESANAD Member";
  const resolvedDisplayName = (
    preferredDisplayName?.trim() ||
    user.displayName?.trim() ||
    emailPrefix
  ).slice(0, 120);

  // Guard: Firestore rules require incoming().email == request.auth.token.email
  if (!user.email) {
    return {
      profile: {
        uid: user.uid,
        email: "",
        displayName: resolvedDisplayName,
        photoURL: user.photoURL || undefined,
        role: isBootstrapped ? "super_admin" : "member",
      },
      role: isBootstrapped ? "super_admin" : "member",
      adminRecord: null,
    };
  }

  let profile: AppUserProfile;
  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists()) {
      const payload = stripUndefined({
        uid: user.uid,
        email: user.email.slice(0, 254),
        displayName: resolvedDisplayName,
        photoURL: user.photoURL ? user.photoURL.slice(0, 512) : undefined,
        role: "member" as UserRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "users", user.uid), payload);
      profile = {
        uid: user.uid,
        email: user.email,
        displayName: resolvedDisplayName,
        photoURL: user.photoURL || undefined,
        role: isBootstrapped ? "super_admin" : "member",
      };
    } else {
      const data = userSnap.data();
      const storedName = String(data.displayName || "").trim();
      const storedPhoto = typeof data.photoURL === "string" ? data.photoURL : undefined;
      const shouldSyncName =
        Boolean(preferredDisplayName?.trim()) &&
        storedName !== preferredDisplayName!.trim().slice(0, 120) &&
        (storedName === emailPrefix || storedName === "ESANAD Member" || !storedName);
      const shouldSyncPhoto =
        Boolean(user.photoURL) && !storedPhoto;

      if (shouldSyncName || shouldSyncPhoto) {
        const nextName = shouldSyncName ? preferredDisplayName!.trim().slice(0, 120) : storedName;
        await updateDoc(
          doc(db, "users", user.uid),
          stripUndefined({
            displayName: nextName,
            photoURL: user.photoURL ? user.photoURL.slice(0, 512) : storedPhoto,
            updatedAt: serverTimestamp(),
          })
        ).catch(() => undefined);
      }

      profile = {
        uid: user.uid,
        email: String(data.email || user.email || ""),
        displayName: shouldSyncName ? preferredDisplayName!.trim().slice(0, 120) : (storedName || resolvedDisplayName),
        photoURL: storedPhoto || user.photoURL || undefined,
        role: (data.role as UserRole) || "member",
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  let adminRecord: AdminRoleRecord | null = null;
  let effectiveRole: UserRole = profile.role;

  try {
    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    if (adminSnap.exists() && (!isBootstrapped || adminSnap.data().role === "super_admin")) {
      const data = adminSnap.data();
      adminRecord = {
        uid: user.uid,
        role: data.role as "editor" | "admin" | "super_admin",
        displayName: String(data.displayName || profile.displayName),
        title: String(data.title || "Verification Editor"),
        grantedBy: String(data.grantedBy || user.uid),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
      effectiveRole = adminRecord.role;
      if (isBootstrapped && profile.role !== "super_admin") {
        await updateDoc(doc(db, "users", user.uid), {
          role: "super_admin",
          displayName: profile.displayName.slice(0, 120),
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
      if (isBootstrapped) {
        const editorSnap = await getDoc(doc(db, "editors", user.uid)).catch(() => null);
        if (!editorSnap || !editorSnap.exists()) {
          const editorPayload = stripUndefined({
            uid: user.uid,
            displayName: profile.displayName.slice(0, 120),
            title: adminRecord.title.slice(0, 120),
            specialty: "Platform Governance, Editorial Oversight & Primary Verification",
            role: "super_admin" as const,
            photoURL: profile.photoURL ? profile.photoURL.slice(0, 512) : undefined,
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, "editors", user.uid), editorPayload).catch(() => undefined);
        }
      }
    } else if (isBootstrapped) {
      // Automatically bootstrap or restore verified owner email as Super Admin
      const adminPayload = {
        uid: user.uid,
        role: "super_admin" as const,
        displayName: profile.displayName.slice(0, 120),
        title: "Editor-in-Chief & Super Admin",
        grantedBy: user.uid,
        createdAt: adminSnap.exists() ? adminSnap.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (adminSnap.exists()) {
        await updateDoc(doc(db, "admins", user.uid), {
          role: "super_admin",
          displayName: profile.displayName.slice(0, 120),
          title: "Editor-in-Chief & Super Admin",
          grantedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, "admins", user.uid), adminPayload);
      }
      const editorPayload = stripUndefined({
        uid: user.uid,
        displayName: profile.displayName.slice(0, 120),
        title: "Editor-in-Chief & Super Admin",
        specialty: "Platform Governance, Editorial Oversight & Primary Verification",
        role: "super_admin" as const,
        photoURL: profile.photoURL ? profile.photoURL.slice(0, 512) : undefined,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "editors", user.uid), editorPayload);
      adminRecord = {
        uid: user.uid,
        role: "super_admin",
        displayName: profile.displayName,
        title: "Editor-in-Chief & Super Admin",
        grantedBy: user.uid,
      };
      effectiveRole = "super_admin";
      if (profile.role !== "super_admin") {
        await updateDoc(doc(db, "users", user.uid), {
          role: "super_admin",
          displayName: profile.displayName.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }

  return {
    profile: { ...profile, role: effectiveRole },
    role: effectiveRole,
    adminRecord,
  };
}

export async function updateMyDisplayName(
  uid: string,
  displayName: string,
  isStaff: boolean
): Promise<void> {
  const safeName = displayName.trim().slice(0, 120);
  if (!safeName) return;
  try {
    await updateDoc(doc(db, "users", uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
    if (isStaff) {
      await updateDoc(doc(db, "editors", uid), {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function logAdminAction(
  actorUid: string,
  actorName: string,
  action: string,
  targetId: string,
  details: string
): Promise<void> {
  const id = makeDocId("log");
  try {
    await setDoc(doc(db, "adminLogs", id), {
      actorUid: actorUid.slice(0, 128),
      actorName: (actorName || "Admin").slice(0, 120),
      action: action.slice(0, 120),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminLogs/${id}`);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, "settings", "site"));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data();
    return {
      announcementEnabled: Boolean(data.announcementEnabled),
      announcementText: String(data.announcementText || ""),
      announcementType: data.announcementType === "warning" ? "warning" : "info",
      submissionsEnabled: data.submissionsEnabled !== false,
      requireHumanApprovalForPublic: Boolean(data.requireHumanApprovalForPublic),
      maintenanceNotice: String(
        data.maintenanceNotice || DEFAULT_SITE_SETTINGS.maintenanceNotice
      ),
      editorialContactEmail: String(
        data.editorialContactEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL
      ),
      whatsappTipLine: typeof data.whatsappTipLine === "string" ? data.whatsappTipLine : "",
      updatedByUid: typeof data.updatedByUid === "string" ? data.updatedByUid : undefined,
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(
  settings: SiteSettings,
  actorUid: string,
  actorName: string
): Promise<void> {
  const payload = {
    announcementEnabled: Boolean(settings.announcementEnabled),
    announcementText: settings.announcementText.slice(0, 400),
    announcementType: settings.announcementType === "warning" ? "warning" : "info",
    submissionsEnabled: Boolean(settings.submissionsEnabled),
    requireHumanApprovalForPublic: Boolean(settings.requireHumanApprovalForPublic),
    maintenanceNotice: settings.maintenanceNotice.slice(0, 400),
    editorialContactEmail: settings.editorialContactEmail.slice(0, 254),
    whatsappTipLine: (settings.whatsappTipLine || "").replace(/[^0-9+\-\s()]/g, "").trim().slice(0, 32),
    updatedByUid: actorUid.slice(0, 128),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, "settings", "site"), payload);
    await logAdminAction(
      actorUid,
      actorName,
      "Updated Site Settings",
      "settings/site",
      `Submissions: ${payload.submissionsEnabled ? "ON" : "OFF"}; Require Approval: ${payload.requireHumanApprovalForPublic ? "ON" : "OFF"}; Announcement: ${payload.announcementEnabled ? "ON" : "OFF"}; WhatsApp Tip Line: ${payload.whatsappTipLine || "unset"}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "settings/site");
  }
}

export async function fetchPublicDossiersPage(
  pageSize = 36,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CursorPage<VerificationDossier>> {
  try {
    // Intentionally omits orderBy alongside where("visibility", "==", "public")
    // so Firestore does not require an undeployed composite index.
    const constraints = cursor
      ? [where("visibility", "==", "public"), startAfter(cursor), limit(pageSize)]
      : [where("visibility", "==", "public"), limit(pageSize)];
    const q = query(collection(db, "dossiers"), ...constraints);
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToDossier(d.data(), d.id));
    items.sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "dossiers");
  }
}

export async function fetchStaffDossiersPage(
  pageSize = 50,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CursorPage<VerificationDossier>> {
  try {
    const constraints = cursor
      ? [orderBy("createdAt", "desc"), startAfter(cursor), limit(pageSize)]
      : [orderBy("createdAt", "desc"), limit(pageSize)];
    const q = query(collection(db, "dossiers"), ...constraints);
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToDossier(d.data(), d.id));
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "dossiers");
  }
}

export async function fetchPublicDossiers(): Promise<VerificationDossier[]> {
  const page = await fetchPublicDossiersPage(100);
  return page.items;
}

export async function fetchAllDossiersForStaff(): Promise<VerificationDossier[]> {
  const page = await fetchStaffDossiersPage(100);
  return page.items;
}

export async function fetchUserOwnDossiers(uid: string): Promise<VerificationDossier[]> {
  try {
    const q = query(
      collection(db, "dossiers"),
      where("submittedByUid", "==", uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToDossier(d.data(), d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "dossiers");
  }
}

export async function saveNewDossier(
  dossier: VerificationDossier,
  submittedByUid: string,
  visibility: "public" | "hidden"
): Promise<void> {
  const payload = {
    ...sanitizeDossierForFirestore(dossier, submittedByUid, visibility),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, "dossiers", dossier.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dossiers/${dossier.id}`);
  }
}

export async function saveEditorialReviewUpdate(
  dossier: VerificationDossier,
  actorUid: string,
  actorName: string
): Promise<void> {
  const payload = stripUndefined({
    verdictGrade: dossier.verdictGrade,
    verdictLabel: dossier.verdictLabel.slice(0, 160),
    journalisticVerdict: dossier.journalisticVerdict,
    provenanceAssessment: dossier.provenanceAssessment,
    reviewStatus: dossier.humanReview.status,
    humanReview: dossier.humanReview,
    auditTrail: dossier.auditTrail.slice(0, 100),
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, "dossiers", dossier.id), payload);
    await logAdminAction(
      actorUid,
      actorName,
      `Editorial Decision: ${dossier.humanReview.status}`,
      dossier.id,
      `Updated ${dossier.accessionNumber} to ${dossier.verdictGrade} (${dossier.humanReview.status}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `dossiers/${dossier.id}`);
  }
}

export async function saveDossierEvidenceUpdate(
  dossier: VerificationDossier,
  isStaff: boolean
): Promise<void> {
  const payload = stripUndefined({
    evidenceCrossChecks: dossier.evidenceCrossChecks.slice(0, 60),
    groundedCitations: dossier.groundedCitations.slice(0, 60),
    auditTrail: dossier.auditTrail.slice(0, 100),
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, "dossiers", dossier.id), payload);
    if (isStaff && dossier.auditTrail.length > 0) {
      // Keep audit trail compact; adminLogs is reserved for staff moderation/review
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `dossiers/${dossier.id}`);
  }
}

export async function moderateDossier(
  dossierId: string,
  updates: { visibility?: "public" | "hidden"; featured?: boolean },
  actorUid: string,
  actorName: string,
  accessionNumber: string
): Promise<void> {
  const payload = stripUndefined({
    visibility: updates.visibility,
    featured: updates.featured,
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, "dossiers", dossierId), payload);
    await logAdminAction(
      actorUid,
      actorName,
      "Moderated Dossier",
      dossierId,
      `${accessionNumber}: ${[
        updates.visibility ? `visibility=${updates.visibility}` : "",
        updates.featured !== undefined ? `featured=${updates.featured}` : "",
      ]
        .filter(Boolean)
        .join(", ")}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `dossiers/${dossierId}`);
  }
}

export async function deleteDossierRecord(
  dossierId: string,
  actorUid: string,
  actorName: string,
  accessionNumber: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, "dossiers", dossierId));
    await logAdminAction(
      actorUid,
      actorName,
      "Deleted Dossier",
      dossierId,
      `Permanently deleted dossier ${accessionNumber}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `dossiers/${dossierId}`);
  }
}

export async function fetchPublicEditors(): Promise<PublicEditorProfile[]> {
  try {
    const q = query(
      collection(db, "editors"),
      where("role", "in", ["editor", "admin", "super_admin"]),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        displayName: String(data.displayName || "Editor"),
        title: String(data.title || "Verification Editor"),
        specialty: typeof data.specialty === "string" ? data.specialty : undefined,
        role: data.role as "editor" | "admin" | "super_admin",
        photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "editors");
  }
}

export async function fetchUsersPage(
  pageSize = 50,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CursorPage<AppUserProfile>> {
  try {
    const constraints = cursor
      ? [orderBy("createdAt", "desc"), startAfter(cursor), limit(pageSize)]
      : [orderBy("createdAt", "desc"), limit(pageSize)];
    const q = query(collection(db, "users"), ...constraints);
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ""),
        displayName: String(data.displayName || "Member"),
        photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
        role: (data.role as UserRole) || "member",
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "users");
  }
}

export async function fetchAllUsersForAdmin(): Promise<AppUserProfile[]> {
  const page = await fetchUsersPage(100);
  return page.items;
}

export async function fetchAllAdminsForAdmin(): Promise<AdminRoleRecord[]> {
  try {
    const q = query(collection(db, "admins"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        role: data.role as "editor" | "admin" | "super_admin",
        displayName: String(data.displayName || "Staff"),
        title: String(data.title || "Verification Editor"),
        grantedBy: String(data.grantedBy || ""),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admins");
  }
}

export async function assignStaffRole(params: {
  targetUser: AppUserProfile;
  role: "editor" | "admin" | "super_admin";
  title: string;
  specialty: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { targetUser, role, title, specialty, actorUid, actorName } = params;
  try {
    const existingAdminSnap = await getDoc(doc(db, "admins", targetUser.uid));
    if (existingAdminSnap.exists()) {
      await updateDoc(doc(db, "admins", targetUser.uid), {
        role,
        displayName: targetUser.displayName.slice(0, 120),
        title: title.slice(0, 120) || "Verification Editor",
        grantedBy: actorUid.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "admins", targetUser.uid), {
        uid: targetUser.uid,
        role,
        displayName: targetUser.displayName.slice(0, 120),
        title: title.slice(0, 120) || "Verification Editor",
        grantedBy: actorUid.slice(0, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(
      doc(db, "editors", targetUser.uid),
      stripUndefined({
        uid: targetUser.uid,
        displayName: targetUser.displayName.slice(0, 120),
        title: title.slice(0, 120) || "Verification Editor",
        specialty: specialty.slice(0, 240) || "Fact-Checking & Source Lineage",
        role,
        photoURL: targetUser.photoURL?.slice(0, 512),
        updatedAt: serverTimestamp(),
      })
    );

    await updateDoc(doc(db, "users", targetUser.uid), {
      role,
      displayName: targetUser.displayName.slice(0, 120),
      updatedAt: serverTimestamp(),
    });

    await logAdminAction(
      actorUid,
      actorName,
      "Assigned Staff Role",
      targetUser.uid,
      `Set ${targetUser.displayName} to ${role} (${title}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${targetUser.uid}`);
  }
}

export async function revokeStaffRole(params: {
  targetUid: string;
  targetName: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { targetUid, targetName, actorUid, actorName } = params;
  try {
    await deleteDoc(doc(db, "admins", targetUid));
    await deleteDoc(doc(db, "editors", targetUid));
    await updateDoc(doc(db, "users", targetUid), {
      role: "member",
      displayName: targetName.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      actorUid,
      actorName,
      "Revoked Staff Role",
      targetUid,
      `Removed editorial/admin access for ${targetName}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
  }
}

export async function fetchAdminLogsPage(
  pageSize = 40,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CursorPage<AdminAuditLogEntry>> {
  try {
    const constraints = cursor
      ? [orderBy("createdAt", "desc"), startAfter(cursor), limit(pageSize)]
      : [orderBy("createdAt", "desc"), limit(pageSize)];
    const q = query(collection(db, "adminLogs"), ...constraints);
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid || ""),
        actorName: String(data.actorName || "Staff"),
        action: String(data.action || ""),
        targetId: String(data.targetId || ""),
        details: String(data.details || ""),
        createdAt: toIsoString(data.createdAt),
      };
    });
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "adminLogs");
  }
}

export async function fetchAdminLogs(): Promise<AdminAuditLogEntry[]> {
  const page = await fetchAdminLogsPage(100);
  return page.items;
}

export interface LegacyMigrationResult {
  checked: number;
  updated: number;
  alreadyClean: number;
}

const CANONICAL_VERDICT_LABELS: Record<VerdictGrade, string> = {
  sahih: "Authentic (Sahih)",
  hasan: "Supported (Hasan)",
  daif: "Weak Provenance (Da'if)",
  mawdu: "Fabricated (Mawdu')",
};

function isLegacyVerdictLabel(raw: unknown): boolean {
  if (typeof raw !== "string") return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes("mu'allaq") ||
    lower.includes("muallaq") ||
    lower.includes("disputed / needs review") ||
    lower === "weak / unverified" ||
    lower === "weak / unverified (da'if)" ||
    lower === "substantiated" ||
    lower === "substantiated (hasan)" ||
    lower === "fabricated / false" ||
    lower === "fabricated / false (mawdu')"
  );
}

export async function migrateLegacyDossierLabels(
  actorUid: string,
  actorName: string
): Promise<LegacyMigrationResult> {
  try {
    const batchSize = 100;
    let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
    let checked = 0;
    let updated = 0;

    while (true) {
      const q: Query<DocumentData> = cursor
        ? query(collection(db, "dossiers"), startAfter(cursor), limit(batchSize))
        : query(collection(db, "dossiers"), limit(batchSize));
      const snap: QuerySnapshot<DocumentData> = await getDocs(q);
      if (snap.empty) break;

      for (const snapDoc of snap.docs) {
        checked += 1;
        const data = snapDoc.data() as Record<string, unknown>;
        const patch: Record<string, unknown> = {};

        const rawGrade = data.verdictGrade;
        const nextGrade = normalizeLegacyVerdictGrade(rawGrade);
        if (rawGrade !== nextGrade) {
          patch.verdictGrade = nextGrade;
        }

        const canonicalLabel = CANONICAL_VERDICT_LABELS[nextGrade];
        if (isLegacyVerdictLabel(data.verdictLabel) && data.verdictLabel !== canonicalLabel) {
          patch.verdictLabel = canonicalLabel;
        }

        const prov = data.provenanceAssessment as Record<string, unknown> | undefined;
        if (prov && typeof prov === "object") {
          const nextProvGrade = normalizeLegacyVerdictGrade(prov.grade);
          const nextProvLabel = CANONICAL_VERDICT_LABELS[nextProvGrade];
          if (
            prov.grade !== nextProvGrade ||
            (isLegacyVerdictLabel(prov.label) && prov.label !== nextProvLabel)
          ) {
            patch.provenanceAssessment = stripUndefined({
              ...prov,
              grade: nextProvGrade,
              label: nextProvLabel,
            });
          }
        }

        const hr = data.humanReview as Record<string, unknown> | undefined;
        if (hr && typeof hr === "object" && hr.originalAiVerdict !== undefined) {
          const nextOrig = normalizeLegacyVerdictGrade(hr.originalAiVerdict);
          if (hr.originalAiVerdict !== nextOrig) {
            patch.humanReview = stripUndefined({
              ...hr,
              originalAiVerdict: nextOrig,
            });
          }
        }

        if (Array.isArray(data.auditTrail)) {
          let trailChanged = false;
          const nextTrail = data.auditTrail.map((entry) => {
            if (!entry || typeof entry !== "object") return entry;
            const e = entry as Record<string, unknown>;
            const nextStep = normalizeLegacyVerdictGrade(e.verdictAtStep);
            if (e.verdictAtStep !== nextStep) {
              trailChanged = true;
              return { ...e, verdictAtStep: nextStep };
            }
            return e;
          });
          if (trailChanged) {
            patch.auditTrail = nextTrail;
          }
        }

        if (Object.keys(patch).length > 0) {
          patch.updatedAt = serverTimestamp();
          await updateDoc(doc(db, "dossiers", snapDoc.id), patch);
          updated += 1;
        }
      }

      if (snap.docs.length < batchSize) break;
      cursor = snap.docs[snap.docs.length - 1];
    }

    if (updated > 0) {
      await logAdminAction(
        actorUid,
        actorName,
        "Cleaned Legacy Labels",
        "dossiers",
        `Updated ${updated} of ${checked} stored reports to the 4-tier plain-English scale.`
      );
    }

    return {
      checked,
      updated,
      alreadyClean: checked - updated,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, "dossiers");
  }
}

export interface SubmitCorrectionRequestInput {
  type: CorrectionRequestType;
  message: string;
  dossierId?: string;
  accessionNumber?: string;
  headline?: string;
  evidenceUrl?: string;
  submitterName?: string;
  submitterContact?: string;
  submittedByUid?: string;
}

export async function submitCorrectionRequest(
  input: SubmitCorrectionRequestInput
): Promise<string> {
  const id = makeDocId("corr");
  const trimmedUrl = (input.evidenceUrl || "").trim();
  const safeEvidenceUrl =
    trimmedUrl && /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl.slice(0, 1000) : undefined;

  const payload = stripUndefined({
    id,
    type: input.type,
    status: "pending" as const,
    dossierId: input.dossierId?.trim() ? input.dossierId.trim().slice(0, 128) : undefined,
    accessionNumber: input.accessionNumber?.trim()
      ? input.accessionNumber.trim().slice(0, 40)
      : undefined,
    headline: input.headline?.trim() ? input.headline.trim().slice(0, 300) : undefined,
    message: input.message.trim().slice(0, 2500),
    evidenceUrl: safeEvidenceUrl,
    submitterName: input.submitterName?.trim()
      ? input.submitterName.trim().slice(0, 120)
      : undefined,
    submitterContact: input.submitterContact?.trim()
      ? input.submitterContact.trim().slice(0, 200)
      : undefined,
    submittedByUid: input.submittedByUid?.trim()
      ? input.submittedByUid.trim().slice(0, 128)
      : undefined,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, "correction_requests", id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `correction_requests/${id}`);
  }
}

export async function fetchCorrectionRequestsPage(
  pageSize = 50,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CursorPage<CorrectionRequestRecord>> {
  try {
    const constraints = cursor
      ? [orderBy("createdAt", "desc"), startAfter(cursor), limit(pageSize)]
      : [orderBy("createdAt", "desc"), limit(pageSize)];
    const q = query(collection(db, "correction_requests"), ...constraints);
    const snap = await getDocs(q);
    const items: CorrectionRequestRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type:
          data.type === "tip" || data.type === "right_of_reply" ? data.type : "correction",
        status:
          data.status === "reviewing" ||
          data.status === "resolved" ||
          data.status === "dismissed"
            ? data.status
            : "pending",
        dossierId: typeof data.dossierId === "string" ? data.dossierId : undefined,
        accessionNumber:
          typeof data.accessionNumber === "string" ? data.accessionNumber : undefined,
        headline: typeof data.headline === "string" ? data.headline : undefined,
        message: String(data.message || ""),
        evidenceUrl: typeof data.evidenceUrl === "string" ? data.evidenceUrl : undefined,
        submitterName: typeof data.submitterName === "string" ? data.submitterName : undefined,
        submitterContact:
          typeof data.submitterContact === "string" ? data.submitterContact : undefined,
        submittedByUid:
          typeof data.submittedByUid === "string" ? data.submittedByUid : undefined,
        editorialNote: typeof data.editorialNote === "string" ? data.editorialNote : undefined,
        reviewedByName:
          typeof data.reviewedByName === "string" ? data.reviewedByName : undefined,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "correction_requests");
  }
}

export async function updateCorrectionRequestStatus(
  id: string,
  status: CorrectionRequestStatus,
  editorialNote: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  try {
    await updateDoc(doc(db, "correction_requests", id), {
      status,
      editorialNote: editorialNote.trim().slice(0, 1000),
      reviewedByName: (actorName || "Editor").slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      actorUid,
      actorName,
      `Correction Request: ${status}`,
      id,
      editorialNote.trim()
        ? `Set status to ${status}. Note: ${editorialNote.trim().slice(0, 300)}`
        : `Set correction request ${id} to ${status}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `correction_requests/${id}`);
  }
}

export async function deleteCorrectionRequest(
  id: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, "correction_requests", id));
    await logAdminAction(
      actorUid,
      actorName,
      "Deleted Correction Request",
      id,
      `Removed correction/tip submission ${id}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `correction_requests/${id}`);
  }
}

