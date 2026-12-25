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
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AppUserProfile | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRoleRecord | null>(null);
  const [role, setRole] = useState<UserRole>("member");
  const [authReady, setAuthReady] = useState(false);

  const syncProfile = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setAdminRecord(null);
      setRole("member");
      return;
    }
    try {
      const result = await ensureUserProfileAndRole(firebaseUser);
      setProfile(result.profile);
      setAdminRecord(result.adminRecord);
      setRole(result.role);
    } catch {
      // Fallback safely to member if role lookup fails temporarily
      const isOwner =
        firebaseUser.emailVerified &&
        (firebaseUser.email || "").toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();
      setRole(isOwner ? "super_admin" : "member");
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        displayName: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Member",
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
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
      }
      await sendEmailVerification(cred.user).catch(() => undefined);
      await cred.user.reload().catch(() => undefined);
      setUser(auth.currentUser);
      if (auth.currentUser) {
        await syncProfile(auth.currentUser);
      }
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

  const refreshAuthUser = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      await syncProfile(auth.currentUser);
    }
  }, [syncProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isVerified = Boolean(user?.emailVerified);
  const isEditorialStaff =
    isVerified && (role === "editor" || role === "admin" || role === "super_admin");
  const isAdmin = isVerified && (role === "admin" || role === "super_admin");
  const isSuperAdmin = isVerified && role === "super_admin";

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
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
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
