import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Loader2,
  LogOut,
  MailCheck,
  Pin,
  PinOff,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";
import type {
  AdminAuditLogEntry,
  AdminRoleRecord,
  AppUserProfile,
  CorrectionRequestRecord,
  CorrectionRequestStatus,
  SiteSettings,
  VerificationDossier,
} from "../types/esanad";
import { useAuth } from "../auth/AuthContext";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";
import {
  assignStaffRole,
  deleteCorrectionRequest,
  deleteDossierRecord,
  fetchAdminLogsPage,
  fetchAllAdminsForAdmin,
  fetchCorrectionRequestsPage,
  fetchUsersPage,
  migrateLegacyDossierLabels,
  moderateDossier,
  revokeStaffRole,
  saveSiteSettings,
  updateCorrectionRequestStatus,
  type LegacyMigrationResult,
} from "../lib/firestoreService";
import {
  formatShortDate,
  formatTimestamp,
  isSafeHttpUrl,
  REVIEW_STATUS_META,
  ROLE_LABELS,
  VERDICT_META,
} from "../utils/verdictMeta";
import { downloadTextFile } from "../utils/reportExport";
import { AuthPanel } from "./AuthModal";

type AdminTab = "overview" | "dossiers" | "corrections" | "team" | "settings" | "audit";

interface AdminConsoleViewProps {
  dossiers: VerificationDossier[];
  siteSettings: SiteSettings;
  hasMoreDossiers?: boolean;
  loadingMoreDossiers?: boolean;
  onLoadMoreDossiers?: () => Promise<void> | void;
  onRefreshData: () => Promise<void>;
  onSelectDossier: (dossierId: string) => void;
  onSiteSettingsSaved: (next: SiteSettings) => void;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  dossiers,
  siteSettings,
  hasMoreDossiers = false,
  loadingMoreDossiers = false,
  onLoadMoreDossiers,
  onRefreshData,
  onSelectDossier,
  onSiteSettingsSaved,
}) => {
  const {
    user,
    profile,
    role,
    authReady,
    isVerified,
    isEditorialStaff,
    isAdmin,
    isSuperAdmin,
    providers,
    resendVerificationEmail,
    refreshAuthUser,
    sendPasswordReset,
    updateDisplayName,
    logout,
  } = useAuth();
  const { language } = useLanguage();
  const adminTabLabels = SECONDARY_LABELS[language].adminTabs;

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "hidden">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [usersList, setUsersList] = useState<AppUserProfile[]>([]);
  const [usersCursor, setUsersCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreUsers, setHasMoreUsers] = useState(false);
  const [loadingMoreUsers, setLoadingMoreUsers] = useState(false);
  const [correctionsList, setCorrectionsList] = useState<CorrectionRequestRecord[]>([]);
  const [correctionsCursor, setCorrectionsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreCorrections, setHasMoreCorrections] = useState(false);
  const [loadingMoreCorrections, setLoadingMoreCorrections] = useState(false);
  const [correctionFilter, setCorrectionFilter] = useState<"all" | CorrectionRequestStatus>("all");
  const [editorialNoteDrafts, setEditorialNoteDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteCorrectionId, setConfirmDeleteCorrectionId] = useState<string | null>(null);
  const [adminsList, setAdminsList] = useState<AdminRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [auditCursor, setAuditCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreAuditLogs, setHasMoreAuditLogs] = useState(false);
  const [loadingMoreAuditLogs, setLoadingMoreAuditLogs] = useState(false);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [accountNameDraft, setAccountNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [migrationResult, setMigrationResult] = useState<LegacyMigrationResult | null>(null);

  useEffect(() => {
    setAccountNameDraft(profile?.displayName || user?.displayName || "");
  }, [profile?.displayName, user?.displayName]);

  // Role grant editor modal state
  const [roleTarget, setRoleTarget] = useState<AppUserProfile | null>(null);
  const [roleChoice, setRoleChoice] = useState<"editor" | "admin" | "super_admin">("editor");
  const [roleTitle, setRoleTitle] = useState("Verification Editor");
  const [roleSpecialty, setRoleSpecialty] = useState("Public Policy, Media & Source Lineage");

  // Site settings form state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const loadAdminExtras = useCallback(async () => {
    if (!isEditorialStaff) return;
    setLoadingAdminData(true);
    try {
      const promises: Promise<void>[] = [
        fetchCorrectionRequestsPage(30).then((page) => {
          setCorrectionsList(page.items);
          setCorrectionsCursor(page.lastDoc);
          setHasMoreCorrections(page.hasMore);
        }),
      ];
      if (isAdmin) {
        promises.push(
          fetchUsersPage(30).then((page) => {
            setUsersList(page.items);
            setUsersCursor(page.lastDoc);
            setHasMoreUsers(page.hasMore);
          }),
          fetchAllAdminsForAdmin().then(setAdminsList),
          fetchAdminLogsPage(40).then((page) => {
            setAuditLogs(page.items);
            setAuditCursor(page.lastDoc);
            setHasMoreAuditLogs(page.hasMore);
          })
        );
      }
      await Promise.all(promises);
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to load admin records.",
      });
    } finally {
      setLoadingAdminData(false);
    }
  }, [isEditorialStaff, isAdmin]);

  const handleLoadMoreAuditLogs = async () => {
    if (!hasMoreAuditLogs || loadingMoreAuditLogs || !auditCursor) return;
    setLoadingMoreAuditLogs(true);
    try {
      const page = await fetchAdminLogsPage(40, auditCursor);
      setAuditCursor(page.lastDoc);
      setHasMoreAuditLogs(page.hasMore);
      setAuditLogs((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        return [...prev, ...page.items.filter((a) => !seen.has(a.id))];
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not load more audit events.",
      });
    } finally {
      setLoadingMoreAuditLogs(false);
    }
  };

  const handleLoadMoreUsers = async () => {
    if (!hasMoreUsers || loadingMoreUsers || !usersCursor) return;
    setLoadingMoreUsers(true);
    try {
      const page = await fetchUsersPage(30, usersCursor);
      setUsersCursor(page.lastDoc);
      setHasMoreUsers(page.hasMore);
      setUsersList((prev) => {
        const seen = new Set(prev.map((u) => u.uid));
        return [...prev, ...page.items.filter((u) => !seen.has(u.uid))];
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not load more users.",
      });
    } finally {
      setLoadingMoreUsers(false);
    }
  };

  const handleLoadMoreCorrections = async () => {
    if (!hasMoreCorrections || loadingMoreCorrections || !correctionsCursor) return;
    setLoadingMoreCorrections(true);
    try {
      const page = await fetchCorrectionRequestsPage(30, correctionsCursor);
      setCorrectionsCursor(page.lastDoc);
      setHasMoreCorrections(page.hasMore);
      setCorrectionsList((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...page.items.filter((c) => !seen.has(c.id))];
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not load more submissions.",
      });
    } finally {
      setLoadingMoreCorrections(false);
    }
  };

  const handleUpdateCorrectionStatus = async (
    req: CorrectionRequestRecord,
    nextStatus: CorrectionRequestStatus
  ) => {
    if (!user) return;
    setActionBusyId(req.id);
    setFeedback(null);
    const note = (editorialNoteDrafts[req.id] ?? req.editorialNote ?? "").trim();
    try {
      await updateCorrectionRequestStatus(
        req.id,
        nextStatus,
        note,
        user.uid,
        profile?.displayName || user.email || "Editor"
      );
      setCorrectionsList((prev) =>
        prev.map((item) =>
          item.id === req.id
            ? {
                ...item,
                status: nextStatus,
                editorialNote: note,
                reviewedByName: profile?.displayName || user.email || "Editor",
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
      if (isAdmin) {
        void fetchAdminLogsPage(40)
          .then((page) => {
            setAuditLogs(page.items);
            setAuditCursor(page.lastDoc);
            setHasMoreAuditLogs(page.hasMore);
          })
          .catch(() => undefined);
      }
      setFeedback({
        kind: "ok",
        text: `Marked submission ${req.id} as ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not update correction status.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteCorrection = async (req: CorrectionRequestRecord) => {
    if (!user || !isAdmin) return;
    setActionBusyId(req.id);
    setFeedback(null);
    try {
      await deleteCorrectionRequest(
        req.id,
        user.uid,
        profile?.displayName || user.email || "Admin"
      );
      setCorrectionsList((prev) => prev.filter((item) => item.id !== req.id));
      setConfirmDeleteCorrectionId(null);
      void fetchAdminLogsPage(40)
        .then((page) => {
          setAuditLogs(page.items);
          setAuditCursor(page.lastDoc);
          setHasMoreAuditLogs(page.hasMore);
        })
        .catch(() => undefined);
      setFeedback({ kind: "ok", text: `Removed submission ${req.id}.` });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not delete submission.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  useEffect(() => {
    if (isEditorialStaff) {
      void loadAdminExtras();
    }
  }, [isEditorialStaff, loadAdminExtras]);

  const stats = useMemo(() => {
    const total = dossiers.length;
    const pending = dossiers.filter((d) => d.humanReview.status === "pending_review").length;
    const peer = dossiers.filter((d) => d.humanReview.status === "in_peer_review").length;
    const certified = dossiers.filter((d) => d.humanReview.status === "certified").length;
    const amended = dossiers.filter((d) => d.humanReview.status === "amended").length;
    const hidden = dossiers.filter((d) => d.visibility === "hidden").length;
    const featured = dossiers.filter((d) => d.featured).length;

    const byVerdict: Record<string, number> = {
      sahih: 0,
      hasan: 0,
      daif: 0,
      mawdu: 0,
    };
    const byCategory: Record<string, number> = {};
    for (const d of dossiers) {
      byVerdict[d.verdictGrade] = (byVerdict[d.verdictGrade] ?? 0) + 1;
      byCategory[d.category] = (byCategory[d.category] ?? 0) + 1;
    }
    return { total, pending, peer, certified, amended, hidden, featured, byVerdict, byCategory };
  }, [dossiers]);

  const filteredDossiers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (visibilityFilter !== "all" && (d.visibility ?? "public") !== visibilityFilter) {
        return false;
      }
      if (statusFilter !== "all" && d.humanReview.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.accessionNumber.toLowerCase().includes(q) ||
        d.headline.toLowerCase().includes(q) ||
        d.claimText.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
      );
    });
  }, [dossiers, searchTerm, visibilityFilter, statusFilter]);

  const pendingCorrectionsCount = useMemo(
    () => correctionsList.filter((c) => c.status === "pending").length,
    [correctionsList]
  );

  const filteredCorrections = useMemo(
    () =>
      correctionFilter === "all"
        ? correctionsList
        : correctionsList.filter((c) => c.status === correctionFilter),
    [correctionsList, correctionFilter]
  );

  const handleToggleVisibility = async (d: VerificationDossier) => {
    if (!user) return;
    const next = d.visibility === "hidden" ? "public" : "hidden";
    setActionBusyId(d.id);
    setFeedback(null);
    try {
      await moderateDossier(
        d.id,
        { visibility: next },
        user.uid,
        profile?.displayName || user.email || "Admin",
        d.accessionNumber
      );
      await onRefreshData();
      if (isAdmin) await loadAdminExtras();
      setFeedback({
        kind: "ok",
        text: `${d.accessionNumber} is now ${next === "public" ? "publicly visible" : "hidden from the public archive"}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not update visibility.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleFeatured = async (d: VerificationDossier) => {
    if (!user) return;
    const next = !d.featured;
    setActionBusyId(d.id);
    setFeedback(null);
    try {
      await moderateDossier(
        d.id,
        { featured: next },
        user.uid,
        profile?.displayName || user.email || "Admin",
        d.accessionNumber
      );
      await onRefreshData();
      if (isAdmin) await loadAdminExtras();
      setFeedback({
        kind: "ok",
        text: `${d.accessionNumber} ${next ? "pinned to featured" : "unpinned"}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not update featured state.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmDelete = async (d: VerificationDossier) => {
    if (!user || !isAdmin) return;
    setActionBusyId(d.id);
    setFeedback(null);
    try {
      await deleteDossierRecord(
        d.id,
        user.uid,
        profile?.displayName || user.email || "Admin",
        d.accessionNumber
      );
      setConfirmDeleteId(null);
      await onRefreshData();
      await loadAdminExtras();
      setFeedback({
        kind: "ok",
        text: `Permanently deleted ${d.accessionNumber}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not delete dossier.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportJson = () => {
    downloadTextFile(
      `esanad-archive-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(dossiers, null, 2),
      "application/json;charset=utf-8"
    );
  };

  const handleExportCsv = () => {
    const header = [
      "Accession",
      "SubmittedAt",
      "Headline",
      "Category",
      "Verdict",
      "Confidence",
      "ReviewStatus",
      "Visibility",
      "Featured",
      "Editor",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = dossiers.map((d) =>
      [
        d.accessionNumber,
        d.submittedAt,
        d.headline,
        d.category,
        d.verdictGrade,
        d.confidenceScore,
        d.humanReview.status,
        d.visibility ?? "public",
        Boolean(d.featured),
        d.humanReview.assignedEditor,
      ]
        .map(esc)
        .join(",")
    );
    downloadTextFile(
      `esanad-archive-export-${new Date().toISOString().slice(0, 10)}.csv`,
      [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  const handleSaveRoleAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !roleTarget) return;
    setActionBusyId(roleTarget.uid);
    setFeedback(null);
    try {
      await assignStaffRole({
        targetUser: roleTarget,
        role: roleChoice,
        title: roleTitle.trim() || "Verification Editor",
        specialty: roleSpecialty.trim() || "Fact-Checking & Source Lineage",
        actorUid: user.uid,
        actorName: profile?.displayName || user.email || "Admin",
      });
      setRoleTarget(null);
      await loadAdminExtras();
      setFeedback({
        kind: "ok",
        text: `Updated ${roleTarget.displayName}'s role to ${roleChoice}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not assign role.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRevokeStaff = async (target: AdminRoleRecord) => {
    if (!user) return;
    setActionBusyId(target.uid);
    setFeedback(null);
    try {
      await revokeStaffRole({
        targetUid: target.uid,
        targetName: target.displayName,
        actorUid: user.uid,
        actorName: profile?.displayName || user.email || "Admin",
      });
      await loadAdminExtras();
      setFeedback({
        kind: "ok",
        text: `Revoked editorial/admin access for ${target.displayName}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not revoke access.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setActionBusyId("settings");
    setFeedback(null);
    try {
      await saveSiteSettings(
        settingsDraft,
        user.uid,
        profile?.displayName || user.email || "Admin"
      );
      onSiteSettingsSaved(settingsDraft);
      await loadAdminExtras();
      setFeedback({ kind: "ok", text: "Live site settings saved successfully." });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to save site settings.",
      });
    } finally {
      setActionBusyId(null);
    }
  };

  // Loading auth gate
  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 flex flex-col items-center justify-center gap-3 text-[#4C5B73]">
        <Loader2 className="w-6 h-6 animate-spin text-[#1436A0]" />
        <p className="text-sm">Checking authentication session...</p>
      </div>
    );
  }

  // Signed-out gate: show Google + Email/Password Sign-In / Sign-Up
  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-6">
        <div className="max-w-md mx-auto text-center space-y-2">
          <p className="text-xs font-mono font-semibold text-[#EA580C] tracking-wider uppercase">
            Editorial Governance &amp; Security
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1E59]">
            ESANAD Admin Console
          </h1>
        </div>
        <AuthPanel
          title="Sign in to Admin Console"
          subtitle="Use Google or your email account. New accounts start as members until promoted by an ESANAD Super Admin."
        />
      </div>
    );
  }

  // Unverified email gate
  if (!isVerified) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16">
        <div className="bg-white border border-[#DCE3EF] rounded-xl p-7 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#FFF4EC] text-[#EA580C] flex items-center justify-center mx-auto">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#0B1E59]">
            Verify your email address
          </h1>
          <p className="text-sm text-[#4C5B73] leading-relaxed">
            We require email verification before granting editorial permissions or saving reports.
            Check the inbox (and spam folder) for <strong className="text-[#0F172A]">{user.email}</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={verifyBusy}
              onClick={async () => {
                setVerifyBusy(true);
                setFeedback(null);
                try {
                  const verified = await refreshAuthUser();
                  if (!verified) {
                    setFeedback({
                      kind: "err",
                      text: "Email is still unverified. Click the link in your inbox first, then retry.",
                    });
                  }
                } catch {
                  setFeedback({ kind: "err", text: "Could not refresh account status." });
                } finally {
                  setVerifyBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] disabled:opacity-60"
            >
              {verifyBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>I&apos;ve Verified — Refresh</span>
            </button>
            <button
              type="button"
              disabled={verifyBusy}
              onClick={async () => {
                setVerifyBusy(true);
                try {
                  await resendVerificationEmail();
                  setFeedback({ kind: "ok", text: "Verification email resent." });
                } catch {
                  setFeedback({ kind: "err", text: "Please wait a moment before resending." });
                } finally {
                  setVerifyBusy(false);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-[#0F172A] bg-[#EDF1F8] rounded-md hover:bg-[#E1E8F4] disabled:opacity-60"
            >
              Resend Link
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 text-xs font-medium text-[#4C5B73] hover:text-[#B91C1C]"
            >
              Sign Out
            </button>
          </div>
          {feedback && (
            <p className={`text-xs ${feedback.kind === "ok" ? "text-[#0F6A3C]" : "text-[#B91C1C]"}`}>
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Signed-in verified regular member: clean My Account card
  if (!isEditorialStaff) {
    const myDossiersCount = dossiers.filter((d) => d.submittedByUid === user.uid).length;
    const hasPasswordProvider = providers.includes("password");
    const hasGoogleProvider = providers.includes("google.com");

    return (
      <div className="max-w-xl mx-auto px-6 py-12 space-y-6">
        <div className="bg-white border border-[#DCE3EF] rounded-xl p-6 sm:p-7 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-[#EDF1F8]">
            {profile?.photoURL || user.photoURL ? (
              <img
                src={profile?.photoURL || user.photoURL || ""}
                alt={profile?.displayName || "Account avatar"}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#DCE3EF] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#EDF1F8] text-[#1436A0] flex items-center justify-center shrink-0">
                <Shield className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="font-serif text-2xl font-semibold text-[#0B1E59] truncate">
                {profile?.displayName || user.displayName || "ESANAD Member"}
              </h1>
              <p className="text-xs text-[#4C5B73] truncate">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-[#EDF1F8] text-[#1436A0] uppercase">
                  Member
                </span>
                <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#0F6A3C]">
                  Email Verified
                </span>
                {hasGoogleProvider && (
                  <span className="px-2 py-0.5 rounded bg-[#F6F8FC] border border-[#DCE3EF] text-[#4C5B73]">
                    Google
                  </span>
                )}
                {hasPasswordProvider && (
                  <span className="px-2 py-0.5 rounded bg-[#F6F8FC] border border-[#DCE3EF] text-[#4C5B73]">
                    Email/Password
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg bg-[#F6F8FC] border border-[#DCE3EF] p-3.5">
              <p className="text-[11px] text-[#4C5B73]">Your Saved Reports</p>
              <p className="font-mono text-2xl font-semibold text-[#1436A0] tabular-nums mt-0.5">
                {myDossiersCount}
              </p>
            </div>
            <div className="rounded-lg bg-[#F6F8FC] border border-[#DCE3EF] p-3.5">
              <p className="text-[11px] text-[#4C5B73]">Editorial Access</p>
              <p className="text-sm font-semibold text-[#0B1E59] mt-2">
                By Admin Invite
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!accountNameDraft.trim()) return;
              setSavingName(true);
              setFeedback(null);
              try {
                await updateDisplayName(accountNameDraft);
                setFeedback({ kind: "ok", text: "Display name updated." });
              } catch (err) {
                setFeedback({
                  kind: "err",
                  text: err instanceof Error ? err.message : "Could not update display name.",
                });
              } finally {
                setSavingName(false);
              }
            }}
            className="space-y-2.5 pt-2"
          >
            <label htmlFor="member-display-name" className="block text-xs font-semibold text-[#0F172A]">
              Display Name
            </label>
            <div className="flex gap-2">
              <input
                id="member-display-name"
                type="text"
                maxLength={120}
                value={accountNameDraft}
                onChange={(e) => setAccountNameDraft(e.target.value)}
                className="flex-1 h-9 px-3 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-md focus:bg-white focus:border-[#1436A0] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingName || !accountNameDraft.trim()}
                className="px-4 h-9 text-xs font-semibold text-white bg-[#1436A0] hover:bg-[#0E287A] rounded-md disabled:opacity-50"
              >
                {savingName ? "Saving..." : "Save"}
              </button>
            </div>
          </form>

          {feedback && (
            <p className={`text-xs ${feedback.kind === "ok" ? "text-[#0F6A3C]" : "text-[#B91C1C]"}`}>
              {feedback.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EDF1F8]">
            {hasPasswordProvider && user.email ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendPasswordReset(user.email!);
                    setFeedback({ kind: "ok", text: `Password reset email sent to ${user.email}.` });
                  } catch {
                    setFeedback({ kind: "err", text: "Could not send password reset email right now." });
                  }
                }}
                className="text-xs font-semibold text-[#1436A0] hover:underline"
              >
                Send Password Reset Email
              </button>
            ) : (
              <span className="text-[11px] text-[#55657E]">
                Password managed by your Google account.
              </span>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
    badge?: number;
  }> = [
    { id: "overview", label: adminTabLabels.overview, icon: <BarChart3 className="w-4 h-4" /> },
    { id: "dossiers", label: adminTabLabels.dossiers, icon: <ClipboardList className="w-4 h-4" /> },
    {
      id: "corrections",
      label: adminTabLabels.corrections,
      icon: <Flag className="w-4 h-4" />,
      badge: pendingCorrectionsCount,
    },
    { id: "team", label: adminTabLabels.team, icon: <Users className="w-4 h-4" />, adminOnly: true },
    { id: "settings", label: adminTabLabels.settings, icon: <Settings className="w-4 h-4" />, adminOnly: true },
    { id: "audit", label: adminTabLabels.audit, icon: <ShieldCheck className="w-4 h-4" />, adminOnly: true },
  ];

  const visibleTabs = tabs.filter((tab) => !tab.adminOnly || isAdmin);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-5 pb-6 border-b border-[#DCE3EF]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono font-semibold text-[#EA580C] uppercase tracking-wider">
            ESANAD Live Operations · {role.replace("_", " ").toUpperCase()}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1E59]">
            Admin Console
          </h1>
          <p className="text-sm text-[#4C5B73]">
            Signed in as <strong className="text-[#0F172A]">{profile?.displayName}</strong> (
            {user.email})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await onRefreshData();
              await loadAdminExtras();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? "animate-spin" : ""}`} />
            <span>Refresh Live Data</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4C5B73] bg-white border border-[#DCE3EF] rounded-md hover:text-[#B91C1C]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-[#DCE3EF] pb-3">
        {visibleTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                active
                  ? "bg-[#1436A0] text-white"
                  : "bg-white text-[#4C5B73] border border-[#DCE3EF] hover:text-[#1436A0]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full tabular-nums ${
                    active ? "bg-[#EA580C] text-white" : "bg-[#FFF4EC] text-[#EA580C]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-xs font-medium ${
            feedback.kind === "ok"
              ? "bg-[#ECFDF5] border-[#0F6A3C]/25 text-[#0F6A3C]"
              : "bg-[#FEF2F2] border-[#B91C1C]/25 text-[#B91C1C]"
          }`}
        >
          {feedback.kind === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
            {[
              { label: "Total Reports", value: stats.total, color: "text-[#0B1E59]" },
              { label: "Pending Review", value: stats.pending, color: "text-[#EA580C]" },
              { label: "Peer Review", value: stats.peer, color: "text-[#1436A0]" },
              { label: "Certified", value: stats.certified, color: "text-[#0F6A3C]" },
              { label: "Amended", value: stats.amended, color: "text-[#0F6A3C]" },
              { label: "Hidden / Unlisted", value: stats.hidden, color: "text-[#B45309]" },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#DCE3EF] rounded-lg p-4">
                <p className="text-[11px] font-mono text-[#4C5B73]">{kpi.label}</p>
                <p className={`mt-1 font-serif text-3xl font-semibold tabular-nums ${kpi.color}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE3EF] rounded-lg p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                Verdict Distribution
              </h2>
              <div className="space-y-3">
                {(["sahih", "hasan", "daif", "mawdu"] as const).map((grade) => {
                  const count = stats.byVerdict[grade] ?? 0;
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={grade} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${VERDICT_META[grade].inkClass}`}>
                          {VERDICT_META[grade].fullLabel}
                        </span>
                        <span className="font-mono text-[#4C5B73] tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EDF1F8] overflow-hidden">
                        <div
                          className="h-full bg-[#1436A0] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3EF] rounded-lg p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                Submissions by Desk
              </h2>
              {Object.keys(stats.byCategory).length === 0 ? (
                <p className="text-xs text-[#4C5B73]">
                  No reports submitted yet. Verified claims will appear here automatically.
                </p>
              ) : (
                <div className="divide-y divide-[#EDF1F8]">
                  {Object.entries(stats.byCategory)
                    .sort((a, b) => b[1] - a[1])
                    .map(([cat, count]) => (
                      <div key={cat} className="py-2.5 flex items-center justify-between text-sm">
                        <span className="text-[#0F172A]">{cat}</span>
                        <span className="font-mono text-xs font-semibold text-[#1436A0] tabular-nums">
                          {count}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#DCE3EF] rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">Archive Backups</h2>
              <p className="text-xs text-[#4C5B73]">
                Download the complete live verification ledger for editorial backups or transparency reports.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#F6F8FC] border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DOSSIERS & MODERATION QUEUE */}
      {activeTab === "dossiers" && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE3EF] rounded-lg p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#55657E] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search accession ID, headline, claim, or category..."
                className="w-full h-9 ps-9 pe-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md focus:bg-white focus:border-[#1436A0] focus:outline-none"
              />
            </div>
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as "all" | "public" | "hidden")}
              className="h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
            >
              <option value="all">All Visibility</option>
              <option value="public">Public Only</option>
              <option value="hidden">Hidden / Unlisted</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
            >
              <option value="all">All Review States</option>
              <option value="pending_review">Pending Review</option>
              <option value="in_peer_review">In Peer Review</option>
              <option value="certified">Certified</option>
              <option value="amended">Amended</option>
            </select>
          </div>

          <div className="w-full bg-white border border-[#DCE3EF] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[680px] text-start border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F8FC] border-b border-[#DCE3EF] font-mono text-[11px] text-[#4C5B73]">
                  <th className="py-3 px-4 text-start font-medium">Report</th>
                  <th className="py-3 px-3 text-start font-medium">Verdict</th>
                  <th className="py-3 px-3 text-start font-medium">Review</th>
                  <th className="py-3 px-3 text-start font-medium">Visibility</th>
                  <th className="py-3 px-4 text-end font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F8]">
                {filteredDossiers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#4C5B73]">
                      No reports match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredDossiers.map((d) => {
                    const busy = actionBusyId === d.id;
                    const vMeta = VERDICT_META[d.verdictGrade];
                    const rMeta = REVIEW_STATUS_META[d.humanReview.status];
                    return (
                      <tr key={d.id} className="hover:bg-[#F6F8FC]/60">
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-mono text-[11px] text-[#4C5B73] flex items-center gap-1.5">
                            <span className="font-semibold text-[#EA580C]">{d.accessionNumber}</span>
                            <span>·</span>
                            <span>{formatShortDate(d.submittedAt)}</span>
                            {d.featured && (
                              <span className="text-[#1436A0] font-sans font-semibold">· Featured</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectDossier(d.id)}
                            className="mt-0.5 text-sm font-semibold text-[#0F172A] hover:text-[#1436A0] text-start line-clamp-1"
                          >
                            {d.headline}
                          </button>
                        </td>
                        <td className={`py-3.5 px-3 font-semibold whitespace-nowrap ${vMeta.inkClass}`}>
                          {vMeta.arabicTerm} ({d.confidenceScore}%)
                        </td>
                        <td className={`py-3.5 px-3 font-semibold whitespace-nowrap ${rMeta.inkClass}`}>
                          {rMeta.label}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              d.visibility === "hidden" ? "text-[#B45309]" : "text-[#0F6A3C]"
                            }`}
                          >
                            {d.visibility === "hidden" ? "Hidden" : "Public"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-end whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleVisibility(d)}
                              title={d.visibility === "hidden" ? "Publish to archive" : "Hide from archive"}
                              className="p-2.5 sm:p-1.5 rounded border border-[#DCE3EF] hover:bg-[#EDF1F8] text-[#1436A0]"
                            >
                              {d.visibility === "hidden" ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleFeatured(d)}
                              title={d.featured ? "Unpin featured" : "Pin as featured"}
                              className="p-2.5 sm:p-1.5 rounded border border-[#DCE3EF] hover:bg-[#EDF1F8] text-[#EA580C]"
                            >
                              {d.featured ? (
                                <PinOff className="w-3.5 h-3.5" />
                              ) : (
                                <Pin className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {isAdmin && (
                              confirmDeleteId === d.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleConfirmDelete(d)}
                                    className="px-2 py-1 text-[11px] font-semibold text-white bg-[#B91C1C] rounded"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 text-[11px] text-[#4C5B73]"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(d.id)}
                                  title="Delete permanently"
                                  className="p-1.5 rounded border border-[#DCE3EF] hover:bg-[#FEF2F2] text-[#B91C1C]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {hasMoreDossiers && onLoadMoreDossiers && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                disabled={loadingMoreDossiers}
                onClick={() => void onLoadMoreDossiers()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] disabled:opacity-60"
              >
                {loadingMoreDossiers && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{loadingMoreDossiers ? "Loading older reports…" : "Load Older Reports"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: CORRECTIONS & RUMOR TIPS QUEUE */}
      {activeTab === "corrections" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DCE3EF] rounded-lg p-4">
            <div
              role="group"
              aria-label="Filter correction requests by status"
              className="inline-flex flex-wrap gap-1 p-1 bg-[#EDF1F8] rounded-md"
            >
              {(["all", "pending", "reviewing", "resolved", "dismissed"] as const).map((status) => {
                const active = correctionFilter === status;
                const count =
                  status === "all"
                    ? correctionsList.length
                    : correctionsList.filter((c) => c.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setCorrectionFilter(status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded capitalize transition-colors ${
                      active
                        ? "bg-[#1436A0] text-white"
                        : "text-[#4C5B73] hover:text-[#0F172A]"
                    }`}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-mono text-[#4C5B73] tabular-nums">
              {pendingCorrectionsCount} pending editorial review
            </span>
          </div>

          {filteredCorrections.length === 0 ? (
            <div className="bg-white border border-[#DCE3EF] rounded-lg p-10 text-center text-xs text-[#4C5B73]">
              No correction requests or rumor tips match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCorrections.map((req) => {
                const busy = actionBusyId === req.id;
                const draftNote = editorialNoteDrafts[req.id] ?? req.editorialNote ?? "";
                const typeBadge =
                  req.type === "tip"
                    ? { label: "Rumor Tip", cls: "bg-[#EFF6FF] text-[#1436A0]" }
                    : req.type === "right_of_reply"
                      ? { label: "Right of Reply", cls: "bg-[#FFFBEB] text-[#92400E]" }
                      : { label: "Correction", cls: "bg-[#FFF4EC] text-[#C2410C]" };
                const statusBadge =
                  req.status === "resolved"
                    ? "text-[#0F6A3C]"
                    : req.status === "dismissed"
                      ? "text-[#475569]"
                      : req.status === "reviewing"
                        ? "text-[#1436A0]"
                        : "text-[#EA580C]";

                return (
                  <article
                    key={req.id}
                    className="bg-white border border-[#DCE3EF] rounded-lg p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className={`font-sans font-semibold px-2 py-0.5 rounded ${typeBadge.cls}`}>
                            {typeBadge.label}
                          </span>
                          <span className={`font-semibold uppercase ${statusBadge}`}>
                            {req.status}
                          </span>
                          <span className="text-[#55657E]">{req.id}</span>
                          {req.createdAt && (
                            <span className="text-[#55657E]">
                              · {formatTimestamp(req.createdAt)}
                            </span>
                          )}
                        </div>
                        {(req.accessionNumber || req.headline) && (
                          <div className="text-xs text-[#0F172A] flex flex-wrap items-center gap-2">
                            {req.dossierId ? (
                              <button
                                type="button"
                                onClick={() => onSelectDossier(req.dossierId!)}
                                className="font-mono font-semibold text-[#1436A0] hover:underline"
                              >
                                {req.accessionNumber || req.dossierId}
                              </button>
                            ) : (
                              <span className="font-mono font-semibold text-[#EA580C]">
                                {req.accessionNumber}
                              </span>
                            )}
                            {req.headline && (
                              <span className="text-[#4C5B73] line-clamp-1">{req.headline}</span>
                            )}
                          </div>
                        )}
                      </div>
                      {(req.submitterName || req.submitterContact) && (
                        <div className="text-[11px] text-[#4C5B73] text-end">
                          {req.submitterName && (
                            <div className="font-semibold text-[#0F172A]">{req.submitterName}</div>
                          )}
                          {req.submitterContact && <div>{req.submitterContact}</div>}
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap bg-[#F6F8FC] border border-[#EDF1F8] rounded-md p-3.5">
                      {req.message}
                    </p>

                    {req.evidenceUrl && isSafeHttpUrl(req.evidenceUrl) && (
                      <a
                        href={req.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1436A0] hover:underline break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{req.evidenceUrl}</span>
                      </a>
                    )}

                    <div className="space-y-2 pt-2 border-t border-[#EDF1F8]">
                      <input
                        type="text"
                        maxLength={1000}
                        value={draftNote}
                        onChange={(e) =>
                          setEditorialNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Add internal editorial note or resolution summary..."
                        className="w-full h-9 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md focus:bg-white focus:border-[#1436A0] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateCorrectionStatus(req, "reviewing")}
                            className="px-3 py-1.5 text-xs font-semibold text-[#1436A0] bg-[#EFF6FF] border border-[#1436A0]/20 rounded hover:bg-[#DBEAFE] disabled:opacity-60"
                          >
                            Start Review
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateCorrectionStatus(req, "resolved")}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F6A3C] rounded hover:bg-[#0B532F] disabled:opacity-60"
                          >
                            Mark Resolved
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateCorrectionStatus(req, "dismissed")}
                            className="px-3 py-1.5 text-xs font-semibold text-[#475569] bg-white border border-[#DCE3EF] rounded hover:bg-[#EDF1F8] disabled:opacity-60"
                          >
                            Dismiss
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          {req.reviewedByName && (
                            <span className="text-[11px] text-[#55657E]">
                              Last updated by {req.reviewedByName}
                            </span>
                          )}
                          {isAdmin &&
                            (confirmDeleteCorrectionId === req.id ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteCorrection(req)}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#B91C1C] rounded"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCorrectionId(null)}
                                  className="px-2 py-1 text-[11px] text-[#4C5B73]"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteCorrectionId(req.id)}
                                title="Delete submission"
                                className="p-1.5 rounded border border-[#DCE3EF] hover:bg-[#FEF2F2] text-[#B91C1C]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {hasMoreCorrections && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    disabled={loadingMoreCorrections}
                    onClick={() => void handleLoadMoreCorrections()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] disabled:opacity-60"
                  >
                    {loadingMoreCorrections && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{loadingMoreCorrections ? "Loading…" : "Load More Submissions"}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USERS & ROLES */}
      {activeTab === "team" && isAdmin && (
        <div className="space-y-6">
          {roleTarget && (
            <form
              onSubmit={handleSaveRoleAssignment}
              className="bg-white border-2 border-[#1436A0] rounded-lg p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                  Assign Role — {roleTarget.displayName} ({roleTarget.email})
                </h2>
                <button
                  type="button"
                  onClick={() => setRoleTarget(null)}
                  className="text-xs text-[#4C5B73] hover:text-[#0F172A]"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Role</label>
                  <select
                    value={roleChoice}
                    onChange={(e) =>
                      setRoleChoice(e.target.value as "editor" | "admin" | "super_admin")
                    }
                    className="w-full h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
                  >
                    <option value="editor">Editor (Review &amp; Certify)</option>
                    <option value="admin">Admin (Full Console)</option>
                    {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Public Board Title
                  </label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Editorial Specialty
                  </label>
                  <input
                    type="text"
                    value={roleSpecialty}
                    onChange={(e) => setRoleSpecialty(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={actionBusyId === roleTarget.uid}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Save Role Assignment</span>
              </button>
            </form>
          )}

          <div className="bg-white border border-[#DCE3EF] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE3EF] flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                Active Editorial &amp; Admin Staff ({adminsList.length})
              </h2>
            </div>
            <div className="divide-y divide-[#EDF1F8]">
              {adminsList.map((staff) => (
                <div
                  key={staff.uid}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{staff.displayName}</p>
                    <p className="text-[#4C5B73]">
                      {staff.title} ·{" "}
                      <span className="font-medium text-[#1436A0]">
                        {ROLE_LABELS[staff.role] ?? staff.role}
                      </span>
                    </p>
                  </div>
                  {staff.uid !== user.uid && (isSuperAdmin || staff.role !== "super_admin") && (
                    <button
                      type="button"
                      disabled={actionBusyId === staff.uid}
                      onClick={() => void handleRevokeStaff(staff)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#B91C1C]/30 rounded-md hover:bg-[#FEF2F2]"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Revoke Access</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="w-full bg-white border border-[#DCE3EF] rounded-lg overflow-x-auto">
            <div className="px-6 py-4 border-b border-[#DCE3EF]">
              <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
                Registered Users ({usersList.length})
              </h2>
              <p className="text-xs text-[#4C5B73]">
                Anyone who signs up with Google or Email appears here so you can promote editors or admins.
              </p>
            </div>
            <table className="w-full min-w-[640px] text-start border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F8FC] border-b border-[#DCE3EF] font-mono text-[11px] text-[#4C5B73]">
                  <th className="py-3 px-6 text-start font-medium">User</th>
                  <th className="py-3 px-4 text-start font-medium">Email</th>
                  <th className="py-3 px-4 text-start font-medium">Role</th>
                  <th className="py-3 px-6 text-end font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F8]">
                {usersList.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#F6F8FC]/60">
                    <td className="py-3.5 px-6 font-semibold text-[#0F172A]">{u.displayName}</td>
                    <td className="py-3.5 px-4 text-[#4C5B73]">{u.email}</td>
                    <td className="py-3.5 px-4 font-mono text-[#1436A0]">{u.role}</td>
                    <td className="py-3.5 px-6 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleTarget(u);
                          setRoleChoice(
                            u.role === "admin" || u.role === "super_admin" ? u.role : "editor"
                          );
                          setRoleTitle(
                            u.role === "admin" ? "Platform Admin" : "Verification Editor"
                          );
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1436A0] border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8]"
                      >
                        Manage Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hasMoreUsers && (
              <div className="p-4 border-t border-[#EDF1F8] flex justify-center">
                <button
                  type="button"
                  disabled={loadingMoreUsers}
                  onClick={() => void handleLoadMoreUsers()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1436A0] bg-[#F6F8FC] border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] disabled:opacity-60"
                >
                  {loadingMoreUsers && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{loadingMoreUsers ? "Loading users…" : "Load More Users"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SITE SETTINGS */}
      {activeTab === "settings" && isAdmin && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#DCE3EF] rounded-lg p-6 sm:p-7 space-y-6 max-w-3xl"
        >
          <div className="space-y-1 pb-4 border-b border-[#DCE3EF]">
            <h2 className="font-serif text-2xl font-semibold text-[#0B1E59]">
              Live Platform Controls
            </h2>
            <p className="text-xs text-[#4C5B73]">
              Changes apply globally to all visitors in real time via Firestore.
            </p>
          </div>

          <label className="flex items-start gap-3 p-4 rounded-lg bg-[#F6F8FC] border border-[#DCE3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={settingsDraft.submissionsEnabled}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, submissionsEnabled: e.target.checked }))
              }
              className="mt-0.5 h-4 w-4 accent-[#1436A0]"
            />
            <div className="text-xs">
              <span className="font-semibold text-[#0F172A] block">
                Allow Public Claim Submissions
              </span>
              <span className="text-[#4C5B73]">
                Turn off to temporarily pause incoming verification requests during maintenance.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-lg bg-[#F6F8FC] border border-[#DCE3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={settingsDraft.requireHumanApprovalForPublic}
              onChange={(e) =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  requireHumanApprovalForPublic: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 accent-[#1436A0]"
            />
            <div className="text-xs">
              <span className="font-semibold text-[#0F172A] block">
                Require Human Approval Before Public Archive
              </span>
              <span className="text-[#4C5B73]">
                When enabled, new AI-generated reports stay hidden in the Review Queue until an
                editor publishes them.
              </span>
            </div>
          </label>

          <div className="space-y-3 pt-2 border-t border-[#DCE3EF]">
            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={settingsDraft.announcementEnabled}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, announcementEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#EA580C]"
              />
              <span>Show Site-Wide Announcement Banner</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={settingsDraft.announcementText}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, announcementText: e.target.value }))
                }
                placeholder="Banner message shown at top of site..."
                className="sm:col-span-3 h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
              />
              <select
                value={settingsDraft.announcementType}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    announcementType: e.target.value === "warning" ? "warning" : "info",
                  }))
                }
                className="h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
              >
                <option value="info">Info (Blue)</option>
                <option value="warning">Alert (Orange)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Maintenance / Paused Submissions Notice
            </label>
            <textarea
              rows={2}
              value={settingsDraft.maintenanceNotice}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, maintenanceNotice: e.target.value }))
              }
              className="w-full p-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Editorial Contact Email
            </label>
            <input
              type="email"
              value={settingsDraft.editorialContactEmail}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, editorialContactEmail: e.target.value }))
              }
              className="w-full h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0F172A]">
              WhatsApp Tip Line Number{" "}
              <span className="font-normal text-[#4C5B73]">(optional, international format)</span>
            </label>
            <input
              type="tel"
              maxLength={32}
              value={settingsDraft.whatsappTipLine || ""}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, whatsappTipLine: e.target.value }))
              }
              placeholder="+234 801 234 5678"
              className="w-full h-10 px-3 text-xs bg-[#F6F8FC] border border-[#DCE3EF] rounded-md"
            />
            <p className="text-[11px] text-[#55657E]">
              When set, readers see a one-tap WhatsApp Tip Line button on the home intake screen
              and Corrections &amp; Contact page to forward rumors directly.
            </p>
          </div>

          <button
            type="submit"
            disabled={actionBusyId === "settings"}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] disabled:opacity-60"
          >
            {actionBusyId === "settings" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save Site Settings</span>
          </button>
        </form>
      )}

      {activeTab === "settings" && isAdmin && (
        <div className="bg-white border border-[#DCE3EF] rounded-lg p-6 sm:p-7 space-y-4 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-[#DCE3EF]">
            <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
              Legacy Record Cleanup
            </h2>
            <p className="text-xs text-[#4C5B73] leading-relaxed">
              Scans saved reports in Firestore and updates any retired{" "}
              <span className="font-mono text-[#0F172A]">muallaq</span> grades or older rating
              labels to the current 4-tier plain-English scale. Safe to run more than once.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={actionBusyId === "legacy-cleanup"}
              onClick={async () => {
                if (!user) return;
                setActionBusyId("legacy-cleanup");
                setFeedback(null);
                setMigrationResult(null);
                try {
                  const res = await migrateLegacyDossierLabels(
                    user.uid,
                    profile?.displayName || user.email || "Admin"
                  );
                  setMigrationResult(res);
                  if (res.updated > 0) {
                    await onRefreshData();
                    await loadAdminExtras();
                  }
                  setFeedback({
                    kind: "ok",
                    text:
                      res.updated > 0
                        ? `Updated ${res.updated} of ${res.checked} stored reports.`
                        : `All ${res.checked} stored reports already use the current scale.`,
                  });
                } catch (err) {
                  setFeedback({
                    kind: "err",
                    text:
                      err instanceof Error
                        ? err.message
                        : "Could not complete legacy label cleanup.",
                  });
                } finally {
                  setActionBusyId(null);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#0E287A] disabled:opacity-60"
            >
              {actionBusyId === "legacy-cleanup" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Clean Up Legacy Labels</span>
            </button>
            {migrationResult && (
              <span className="text-xs font-mono text-[#4C5B73] tabular-nums">
                Checked: {migrationResult.checked} · Updated: {migrationResult.updated} · Clean:{" "}
                {migrationResult.alreadyClean}
              </span>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LOG */}
      {activeTab === "audit" && isAdmin && (
        <div className="bg-white border border-[#DCE3EF] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE3EF]">
            <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
              Immutable Admin Audit Log
            </h2>
            <p className="text-xs text-[#4C5B73]">
              Every review decision, moderation action, role change, and settings update is permanently recorded.
            </p>
          </div>
          {auditLogs.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#4C5B73]">No audit events recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#EDF1F8]">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-6 py-4 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">
                      {log.action} · <span className="text-[#1436A0]">{log.actorName}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#55657E] tabular-nums">
                      {log.createdAt ? formatTimestamp(log.createdAt) : "Just now"}
                    </span>
                  </div>
                  <p className="text-[#4C5B73]">{log.details}</p>
                </div>
              ))}
            </div>
          )}
          {hasMoreAuditLogs && (
            <div className="p-4 border-t border-[#EDF1F8] flex justify-center">
              <button
                type="button"
                disabled={loadingMoreAuditLogs}
                onClick={() => void handleLoadMoreAuditLogs()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1436A0] bg-[#F6F8FC] border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] disabled:opacity-60"
              >
                {loadingMoreAuditLogs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{loadingMoreAuditLogs ? "Loading events…" : "Load More Audit Events"}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
