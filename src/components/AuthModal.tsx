import React, { useState } from "react";
import { Loader2, Lock, Mail, ShieldCheck, User, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

type AuthMode = "signin" | "signup" | "reset";

interface AuthPanelProps {
  onSuccess?: () => void;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please double-check your details.";
    case "auth/email-already-in-use":
      return "An account already exists with this email. Try signing in instead.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before finishing.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups for this site and retry.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in needs to be enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can use Google Sign-In in the meantime.";
    case "auth/too-many-requests":
      return "Too many attempts right now. Please wait a moment and try again.";
    default:
      return error instanceof Error
        ? error.message.replace(/^Firebase:\s*/i, "")
        : "Authentication failed. Please try again.";
  }
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  onSuccess,
  onClose,
  title = "Sign in to ESANAD Check",
  subtitle = "Sign in with Google or email to save your verification dossiers to the live archive or access the Editorial & Admin Console.",
  compact = false,
}) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset } = useAuth();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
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
        setInfoMsg(
          "Account created! A verification link has been sent to your email. Verify your email to submit reports or access admin permissions."
        );
        onSuccess?.();
      } else {
        await sendPasswordReset(email);
        setInfoMsg("Password reset link sent. Check your inbox (and spam folder).");
        setMode("signin");
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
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
                  : title}
            </h2>
            <p className="text-xs text-[#4C5B73] leading-relaxed">{subtitle}</p>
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

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogle}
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

        <div className="relative flex items-center gap-3 text-[11px] font-mono text-[#76859E]">
          <div className="flex-1 h-px bg-[#DCE3EF]" />
          <span>OR WITH EMAIL</span>
          <div className="flex-1 h-px bg-[#DCE3EF]" />
        </div>

        {/* Mode Tabs */}
        {mode !== "reset" && (
          <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EDF1F8] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`py-2 rounded-md transition-colors ${
                mode === "signin"
                  ? "bg-white text-[#1436A0] shadow-sm"
                  : "text-[#4C5B73] hover:text-[#0F172A]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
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
                <User className="w-4 h-4 text-[#76859E] absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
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
              <Mail className="w-4 h-4 text-[#76859E] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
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
                    onClick={() => {
                      setMode("reset");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="text-[11px] font-medium text-[#1436A0] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#76859E] absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                  className="w-full h-10 ps-9 pe-3 text-sm bg-[#F6F8FC] border border-[#DCE3EF] rounded-lg text-[#0F172A] focus:bg-white focus:border-[#1436A0] focus:outline-none"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/25 text-xs text-[#B91C1C] leading-relaxed"
            >
              {errorMsg}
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
                ? "Create Account"
                : mode === "reset"
                  ? "Send Reset Link"
                  : "Sign In with Email"}
            </span>
          </button>

          {mode === "reset" && (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className="w-full text-xs font-medium text-[#4C5B73] hover:text-[#1436A0] py-1"
            >
              Back to Sign In
            </button>
          )}
        </form>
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
  if (!open) return null;
  return (
    <div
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
