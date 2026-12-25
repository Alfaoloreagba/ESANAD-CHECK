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
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import type {
  AdminAuditLogEntry,
  AdminRoleRecord,
  AppUserProfile,
  PublicEditorProfile,
  ReviewStatus,
  SiteSettings,
  UserRole,
  VerificationDossier,
} from "../types/esanad";
import { db, handleFirestoreError, OperationType } from "./firebase";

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
    headline: (dossier.headline || "Verification Dossier").slice(0, 300),
    category: (dossier.category || "Public Policy").slice(0, 80),
    verdictGrade: dossier.verdictGrade,
    verdictLabel: (dossier.verdictLabel || "Disputed / Needs Review").slice(0, 160),
    confidenceScore: Math.max(0, Math.min(100, Number(dossier.confidenceScore) || 0)),
    journalisticVerdict: dossier.journalisticVerdict,
    provenanceAssessment: dossier.provenanceAssessment,
    claimBreakdown: dossier.claimBreakdown?.slice(0, 20),
    urlValidation: dossier.urlValidation,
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

function docToDossier(data: Record<string, unknown>, id: string): VerificationDossier {
  return {
    ...(data as unknown as VerificationDossier),
    id,
    submittedByUid: typeof data.submittedByUid === "string" ? data.submittedByUid : undefined,
    visibility: data.visibility === "hidden" ? "hidden" : "public",
    featured: Boolean(data.featured),
    reviewStatus: (data.reviewStatus as ReviewStatus) ?? "pending_review",
  };
}

export async function ensureUserProfileAndRole(user: User): Promise<{
  profile: AppUserProfile;
  role: UserRole;
  adminRecord: AdminRoleRecord | null;
}> {
  const userPath = `users/${user.uid}`;
  const adminPath = `admins/${user.uid}`;
  const isBootstrapped =
    user.emailVerified &&
    (user.email || "").toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();

  let profile: AppUserProfile;
  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    const displayName =
      (user.displayName || user.email?.split("@")[0] || "ESANAD Member").slice(0, 120);
    if (!userSnap.exists()) {
      const payload = stripUndefined({
        uid: user.uid,
        email: (user.email || "unknown@example.com").slice(0, 254),
        displayName,
        photoURL: user.photoURL ? user.photoURL.slice(0, 512) : undefined,
        role: "member" as UserRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "users", user.uid), payload);
      profile = {
        uid: user.uid,
        email: user.email || "",
        displayName,
        photoURL: user.photoURL || undefined,
        role: isBootstrapped ? "super_admin" : "member",
      };
    } else {
      const data = userSnap.data();
      profile = {
        uid: user.uid,
        email: String(data.email || user.email || ""),
        displayName: String(data.displayName || displayName),
        photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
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
    if (adminSnap.exists()) {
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
    } else if (isBootstrapped) {
      // Automatically bootstrap verified owner email as Super Admin on first sign-in
      const adminPayload = {
        uid: user.uid,
        role: "super_admin" as const,
        displayName: profile.displayName.slice(0, 120),
        title: "Editor-in-Chief & Super Admin",
        grantedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, "admins", user.uid), adminPayload);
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
      `Submissions: ${payload.submissionsEnabled ? "ON" : "OFF"}; Require Approval: ${payload.requireHumanApprovalForPublic ? "ON" : "OFF"}; Announcement: ${payload.announcementEnabled ? "ON" : "OFF"}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "settings/site");
  }
}

export async function fetchPublicDossiers(): Promise<VerificationDossier[]> {
  try {
    const q = query(
      collection(db, "dossiers"),
      where("visibility", "==", "public"),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToDossier(d.data(), d.id));
    return items.sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "dossiers");
  }
}

export async function fetchAllDossiersForStaff(): Promise<VerificationDossier[]> {
  try {
    const q = query(collection(db, "dossiers"), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToDossier(d.data(), d.id));
    return items.sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "dossiers");
  }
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

export async function fetchAllUsersForAdmin(): Promise<AppUserProfile[]> {
  try {
    const q = query(collection(db, "users"), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "users");
  }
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

export async function fetchAdminLogs(): Promise<AdminAuditLogEntry[]> {
  try {
    const q = query(
      collection(db, "adminLogs"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "adminLogs");
  }
}
