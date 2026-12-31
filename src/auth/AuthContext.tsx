import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import type { AdminRoleRecord, AppUserProfile, UserRole } from "../types/esanad";
import { auth, googleProvider } from "../lib/firebase";
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  ensureUserProfileAndRole,
  updateMyDisplayName,
} from "../lib/firestoreService";

interface AuthContextValue {
  user: User | null;
  profile: AppUserProfile | null;
  adminRecord: AdminRoleRecord | null;
  role: UserRole;
  authReady: boolean;
  isVerified: boolean;
  isEditorialStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  providers: string[];
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  updateDisplayName: (nextName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUserProfile | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRoleRecord | null>(null);
  const [role, setRole] = useState<UserRole>("member");
  const [authReady, setAuthReady] = useState(false);

  const syncProfile = useCallback(async (firebaseUser: User | null, preferredName?: string) => {
    if (!firebaseUser) {
      setProfile(null);
      setAdminRecord(null);
      setRole("member");
      return;
    }
    try {
      const result = await ensureUserProfileAndRole(firebaseUser, preferredName);
      setProfile(result.profile);
      setAdminRecord(result.adminRecord);
      setRole(result.role);
    } catch {
      const isOwner =
        firebaseUser.emailVerified &&
        (firebaseUser.email || "").toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();
      setRole(isOwner ? "super_admin" : "member");
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        displayName:
          preferredName?.trim() ||
          firebaseUser.displayName ||
          firebaseUser.email?.split("@")[0] ||
          "Member",
        photoURL: firebaseUser.photoURL || undefined,
        role: isOwner ? "super_admin" : "member",
      });
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await syncProfile(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncProfile]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setUser(cred.user);
    await syncProfile(cred.user, cred.user.displayName || undefined);
  }, [syncProfile]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (cred.user.emailVerified) {
        await cred.user.getIdToken(true).catch(() => undefined);
      }
      setUser(cred.user);
      await syncProfile(cred.user, cred.user.displayName || undefined);
    },
    [syncProfile]
  );

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const trimmedName = displayName.trim().slice(0, 120);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
      }
      await sendEmailVerification(cred.user).catch(() => undefined);
      await cred.user.reload().catch(() => undefined);
      const current = auth.currentUser ?? cred.user;
      setUser(current);
      await syncProfile(current, trimmedName || undefined);
    },
    [syncProfile]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    await current.getIdToken(true);
    const refreshed = auth.currentUser ?? current;
    setUser(refreshed);
    await syncProfile(refreshed, refreshed.displayName || undefined);
    return Boolean(refreshed.emailVerified);
  }, [syncProfile]);

  const isVerified = Boolean(user?.emailVerified);
  const isEditorialStaff =
    isVerified && (role === "editor" || role === "admin" || role === "super_admin");
  const isAdmin = isVerified && (role === "admin" || role === "super_admin");
  const isSuperAdmin = isVerified && role === "super_admin";
  const providers = (user?.providerData ?? []).map((p) => p.providerId).filter(Boolean);

  const updateDisplayName = useCallback(
    async (nextName: string) => {
      const trimmed = nextName.trim().slice(0, 120);
      if (!auth.currentUser || !trimmed) return;
      await updateProfile(auth.currentUser, { displayName: trimmed });
      await updateMyDisplayName(auth.currentUser.uid, trimmed, isEditorialStaff);
      setUser(auth.currentUser);
      setProfile((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
    },
    [isEditorialStaff]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        adminRecord,
        role,
        authReady,
        isVerified,
        isEditorialStaff,
        isAdmin,
        isSuperAdmin,
        providers,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        updateDisplayName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
