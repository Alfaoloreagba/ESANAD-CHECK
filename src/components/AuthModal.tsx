import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";

type AuthMode = "signin" | "signup" | "reset" | "verify_sent";

interface AuthPanelProps {
  onSuccess?: () => void;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

function mapFirebaseAuthError(error: unknown): { message: string; code: string } {
  const code = (error as { code?: string })?.code ?? "";
  const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return {
        code,
        message: "Incorrect email or password. Please double-check your details or reset your password.",
      };
    case "auth/email-already-in-use":
      return {
        code,
        message: "An account already exists with this email address.",
      };
    case "auth/account-exists-with-different-credential":
      return {
        code,
        message: "An account with this email already exists using a different sign-in method (Google or Email/Password). Please sign in with the method you used originally.",
      };
    case "auth/weak-password":
      return { code, message: "Password must be at least 6 characters long." };
    case "auth/invalid-email":
      return { code, message: "Please enter a valid email address." };
    case "auth/user-disabled":
      return { code, message: "This account has been disabled. Contact an administrator." };
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return { code, message: "Google sign-in popup was closed before finishing." };
    case "auth/popup-blocked":
      return {
        code,
        message: "Your browser blocked the sign-in popup. Allow popups for this site and try again.",
      };
    case "auth/unauthorized-domain":
      return {
        code,
        message: `Domain "${host}" is not authorized yet in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    case "auth/operation-not-allowed":
      return {
        code,
        message: "Email/Password sign-in needs to be enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Google Sign-In works immediately.",
      };
    case "auth/network-request-failed":
      return { code, message: "Network error. Check your internet connection and try again." };
    case "auth/too-many-requests":
      return {
        code,
        message: "Too many attempts right now. Please wait a few minutes and try again.",
      };
    default:
      return {
        code,
        message:
          error instanceof Error
            ? error.message.replace(/^Firebase:\s*/i, "")
            : "Authentication failed. Please try again.",
      };
  }
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  onSuccess,
  onClose,
  title = "Sign in to ESANAD Check",
  subtitle = "Sign in with Google or email to save your reports to the live archive or open the Admin Console.",
  compact = false,
}) => {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
  } = useAuth();
  const { language } = useLanguage();
  const authLabels = SECONDARY_LABELS[language].auth;

  const [mode, setMode] = useState<AuthMode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string>("");
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setErrorCode("");
    setInfoMsg(null);
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    setErrorCode("");
    setInfoMsg(null);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorCode(mapped.code);
      setErrorMsg(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode("");
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        if (!password) {
          setErrorMsg("Please enter your password.");
          setBusy(false);
          return;
        }
        await signInWithEmail(email, password);
        onSuccess?.();
      } else if (mode === "signup") {
        if (!displayName.trim()) {
          setErrorMsg("Please enter your full name.");
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg("Password must be at least 6 characters.");
          setBusy(false);
          return;
        }
        await signUpWithEmail(displayName, email, password);
        // Stay open on verify_sent screen so the user clearly sees the email verification step
        setMode("verify_sent");
      } else if (mode === "reset") {
        await sendPasswordReset(email);
        setInfoMsg("Password reset link sent. Check your inbox (and spam folder).");
        setMode("signin");
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorCode(mapped.code);
      setErrorMsg(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const verified = await refreshAuthUser();
      if (verified) {
        onSuccess?.();
      } else {
        setErrorMsg("Your email is not verified yet. Open the verification link in your inbox, then click Refresh again.");
      }
    } catch {
      setErrorMsg("Could not refresh verification status. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await resendVerificationEmail();
      setInfoMsg("Verification link resent. Please check your inbox and spam folder.");
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`bg-white border border-[#DCE3EF] rounded-xl shadow-[0_24px_60px_-24px_rgba(11,30,89,0.28)] overflow-hidden ${
        compact ? "w-full" : "w-full max-w-md mx-auto"
      }`}
    >
      <div className="h-[3px] w-full bg-gradient-to-r from-[#1436A0] via-[#1B1464] to-[#EA580C]" />
      <div className="p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#EA580C] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ESANAD Account</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#0B1E59] leading-tight">
              {mode === "signup"
                ? "Create your account"
                : mode === "reset"
                  ? "Reset password"
                  : mode === "verify_sent"
                    ? "Check your email inbox"
                    : title}
            </h2>
            {mode !== "verify_sent" && (
              <p className="text-xs text-[#4C5B73] leading-relaxed">{subtitle}</p>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign-in dialog"
              className="p-1.5 rounded-md text-[#4C5B73] hover:text-[#0F172A] hover:bg-[#EDF1F8] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {mode === "verify_sent" ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F6F8FC] border border-[#DCE3EF] p-5 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-full bg-[#FFF4EC] text-[#EA580C] flex items-center justify-center mx-auto">
                <MailCheck className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#0B1E59]">
                Account created!
              </p>
              <p className="text-xs text-[#4C5B73] leading-relaxed">
                We sent a verification link to{" "}
                <strong className="text-[#0F172A]">{email}</strong>. Click it to verify your
                account before submitting reports to the shared archive or using editorial permissions.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/25 text-xs text-[#B91C1C]">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#0F6A3C]/25 text-xs text-[#0F6A3C] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{infoMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCheckVerified()}
                className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-xs font-semibold text-white bg-[#1436A0] hover:bg-[#0E287A] rounded-lg disabled:opacity-60 transition-colors"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                <span>I&apos;ve Verified — Continue</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleResend()}
                  className="h-9 px-3 text-xs font-semibold text-[#0F172A] bg-[#EDF1F8] hover:bg-[#E1E8F4] rounded-lg transition-colors"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={() => onSuccess?.()}
                  className="h-9 px-3 text-xs font-medium text-[#4C5B73] hover:text-[#0F172A] border border-[#DCE3EF] rounded-lg transition-colors"
                >
                  Verify Later
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Google Sign-In */}
            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={busy}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 px-4 text-sm font-semibold text-[#0F172A] bg-white border border-[#DCE3EF] rounded-lg hover:bg-[#F6F8FC] hover:border-[#1436A0]/40 disabled:opacity-60 transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center gap-3 text-[11px] font-mono text-[#55657E]">
              <div className="flex-1 h-px bg-[#DCE3EF]" />
              <span>OR WITH EMAIL</span>
              <div className="flex-1 h-px bg-[#DCE3EF]" />
            </div>

            {/* Mode Tabs */}
            {mode !== "reset" && (
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EDF1F8] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className={`py-2 rounded-md transition-colors ${
                    mode === "signin"
                      ? "bg-white text-[#1436A0] shadow-sm"
                      : "text-[#4C5B73] hover:text-[#0F172A]"
                  }`}
                >
                  {authLabels.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={`py-2 rounded-md transition-colors ${
                    mode === "signup"
                      ? "bg-white text-[#1436A0] shadow-sm"
                      : "text-[#4C5B73] hover:text-[#0F172A]"
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#0F172A] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#55657E] absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-10 ps-9 pe-3 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-lg text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#0F172A] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#55657E] absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 ps-9 pe-3 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-lg text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
                  />
                </div>
              </div>

              {mode !== "reset" && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="auth-password" className="text-xs font-medium text-[#0F172A]">
                      Password
                    </label>
                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => switchMode("reset")}
                        className="text-[11px] font-medium text-[#1436A0] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#55657E] absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                      className="w-full h-10 ps-9 pe-10 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-lg text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="p-1.5 text-[#55657E] hover:text-[#1436A0] absolute end-1.5 top-1/2 -translate-y-1/2 rounded-md"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/25 text-xs text-[#B91C1C] leading-relaxed space-y-1.5"
                >
                  <p>{errorMsg}</p>
                  {errorCode === "auth/email-already-in-use" && (
                    <button
                      type="button"
                      onClick={() => switchMode("signin")}
                      className="font-semibold underline text-[#1436A0]"
                    >
                      Switch to Sign In with {email}
                    </button>
                  )}
                </div>
              )}

              {infoMsg && (
                <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#0F6A3C]/25 text-xs text-[#0F6A3C] leading-relaxed">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg shadow-[0_8px_18px_-8px_rgba(234,88,12,0.6)] disabled:opacity-60 transition-colors"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === "signup"
                    ? authLabels.createAccount
                    : mode === "reset"
                      ? "Send Reset Link"
                      : authLabels.signInWithEmail}
                </span>
              </button>

              {mode === "reset" && (
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="w-full text-xs font-medium text-[#4C5B73] hover:text-[#1436A0] py-1"
                >
                  {authLabels.backToSignIn}
                </button>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, title, subtitle }) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const focusFirst = window.setTimeout(() => {
      const target =
        dialogRef.current?.querySelector<HTMLElement>(
          'input:not([disabled]), button:not([disabled])'
        ) ?? null;
      target?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusFirst);
      document.removeEventListener("keydown", onKeyDown);
      prevFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 bg-[#0B1E59]/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <AuthPanel title={title} subtitle={subtitle} onSuccess={onClose} onClose={onClose} />
    </div>
  );
};
