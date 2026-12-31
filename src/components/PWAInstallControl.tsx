import React, { useEffect, useState } from "react";
import { Download, PlusSquare, Share, WifiOff, X } from "lucide-react";
import {
  dismissPWAPrompt,
  isPWADismissed,
  useOnlineStatus,
  usePWAInstall,
} from "../hooks/usePWAInstall";

interface IOSGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const IOSGuideModal: React.FC<IOSGuideModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E59]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-white border border-[#DCE3EF] shadow-[0_24px_60px_-16px_rgba(11,30,89,0.4)] p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/apple-touch-icon.png"
              alt="ESANAD Check"
              className="w-11 h-11 rounded-xl border border-[#DCE3EF] shrink-0"
            />
            <div>
              <h3
                id="ios-install-title"
                className="text-base font-semibold text-[#0B1E59] leading-tight"
              >
                Install ESANAD Check
              </h3>
              <p className="text-xs text-[#4C5B73] mt-0.5">
                Add to your iPhone or iPad Home Screen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="p-1.5 text-[#4C5B73] hover:text-[#0B1E59] hover:bg-[#EDF1F8] rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-[#0F172A]">
          <li className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#EDF1F8] text-[#1436A0] text-xs font-semibold shrink-0 mt-0.5">
              1
            </span>
            <span className="leading-snug">
              Tap the{" "}
              <span className="inline-flex items-center gap-1 font-semibold text-[#1436A0]">
                <Share className="w-3.5 h-3.5" aria-hidden="true" />
                Share
              </span>{" "}
              button in Safari&apos;s toolbar.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#EDF1F8] text-[#1436A0] text-xs font-semibold shrink-0 mt-0.5">
              2
            </span>
            <span className="leading-snug">
              Scroll down and tap{" "}
              <span className="inline-flex items-center gap-1 font-semibold text-[#1436A0]">
                <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" />
                Add to Home Screen
              </span>
              .
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#EDF1F8] text-[#1436A0] text-xs font-semibold shrink-0 mt-0.5">
              3
            </span>
            <span className="leading-snug">
              Tap <strong className="text-[#0B1E59]">Add</strong> to launch ESANAD Check just like an app.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-md bg-[#0B1E59] hover:bg-[#1436A0] text-white text-xs font-semibold transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: "footer" | "mobile";
  onClickComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = "footer",
  onClickComplete,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onClickComplete?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (variant === "mobile") {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full py-2.5 px-4 text-xs font-semibold text-[#0B1E59] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#F6F8FC] transition-colors flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-[#EA580C]" />
          <span>Install App</span>
        </button>
        <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1.5 text-white hover:text-[#FB923C] transition-colors font-semibold"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
      <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
    </>
  );
};

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => isPWADismissed());
  const [visible, setVisible] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 2200);
    return () => window.clearTimeout(timer);
  }, [isInstalled, dismissed, isInstallable, isIOS]);

  const handleDismiss = () => {
    dismissPWAPrompt();
    setDismissed(true);
    setVisible(false);
  };

  const handleInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        handleDismiss();
      } else {
        setVisible(false);
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!visible && !showIOSGuide) {
    return null;
  }

  return (
    <>
      {visible && (
        <div
          role="region"
          aria-label="Install ESANAD Check app"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-5 z-40 sm:w-[340px] rounded-xl bg-white border border-[#DCE3EF] shadow-[0_20px_50px_-14px_rgba(11,30,89,0.32)] p-4 no-print"
        >
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="ESANAD Check"
              className="w-11 h-11 rounded-xl border border-[#DCE3EF] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B1E59] leading-tight">
                Install ESANAD Check
              </p>
              <p className="text-xs text-[#4C5B73] mt-0.5 leading-snug">
                Save to your home screen for fast, app-like fact-checking.
              </p>
              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => void handleInstall()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isIOS && !isInstallable ? "How to Install" : "Install App"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-[#4C5B73] hover:text-[#0B1E59] hover:bg-[#EDF1F8] transition-colors"
                >
                  Not now
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="p-1 text-[#4C5B73] hover:text-[#0B1E59] hover:bg-[#EDF1F8] rounded-md transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 start-4 z-50 inline-flex items-center gap-2 rounded-md bg-[#0B1E59] border border-[#1436A0] px-3 py-2 text-xs font-medium text-white shadow-lg no-print"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FB923C]" />
      <span>Offline — live verification requires internet</span>
    </div>
  );
};
