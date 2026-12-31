import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, LogIn, LogOut, MailCheck, Menu, Shield, UserCheck, X } from "lucide-react";
import type { AppView } from "../types/esanad";
import { useAuth } from "../auth/AuthContext";
import { SUPPORTED_LANGUAGES } from "../i18n/languages";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";
import { PWAInstallButton } from "./PWAInstallControl";

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartNewVerification: () => void;
  onOpenAuth: () => void;
}

const ESANAD_LOGO_SRC = "/assets/aistudio/SAVE_20261223_082009_986421e3.png";

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onStartNewVerification,
  onOpenAuth,
}) => {
  const { language, languageMeta, setLanguage, t } = useLanguage();
  const topBar = SECONDARY_LABELS[language].topBar;
  const { user, profile, role, isVerified, isEditorialStaff, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "verify", label: t.nav.verify },
    { id: "archive", label: t.nav.archive },
    { id: "review", label: t.nav.review },
    { id: "methodology", label: t.nav.methodology },
    ...(isEditorialStaff ? [{ id: "admin" as AppView, label: topBar.admin }] : []),
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#DCE3EF] shadow-[0_4px_20px_-14px_rgba(11,30,89,0.22)] no-print">
      <div
        className="h-[3px] w-full bg-gradient-to-r from-[#1436A0] via-[#1B1464] to-[#EA580C]"
        aria-hidden="true"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Official ESANAD logo on seamless white canvas */}
        <button
          type="button"
          onClick={() => handleNavClick("verify")}
          aria-label={t.nav.homeAria}
          className="inline-flex items-center shrink-0 focus-visible:outline-[#1436A0] rounded-sm"
        >
          <img
            src={ESANAD_LOGO_SRC}
            alt="ESANAD Check"
            className="h-9 sm:h-10 w-auto object-contain block select-none"
          />
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#4C5B73]"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? "text-[#1436A0] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-[22px] after:h-[2.5px] after:bg-[#EA580C]"
                    : "hover:text-[#1436A0]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher + Primary Action in ESANAD Orange */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop / Tablet Language Dropdown */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-label={t.nav.selectLanguage}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#1436A0] hover:bg-[#EDF1F8] border border-[#DCE3EF] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#1436A0]" />
              <span className="font-mono">{languageMeta.shortCode}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#4C5B73] transition-transform ${
                  langMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label={t.nav.selectLanguage}
                className="absolute end-0 mt-2 w-44 rounded-lg bg-white border border-[#DCE3EF] shadow-[0_16px_36px_-14px_rgba(11,30,89,0.28)] py-1.5 z-50"
              >
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-start text-xs flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? "bg-[#EDF1F8] text-[#1436A0] font-semibold"
                          : "text-[#0F172A] hover:bg-[#F6F8FC]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[#4C5B73] w-5">
                          {lang.shortCode}
                        </span>
                        <span dir={lang.dir}>{lang.nativeName}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {user ? (
            <div ref={accountMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                title={user.email || "Account & Admin Console"}
                className="inline-flex items-center gap-2 h-9 px-2.5 text-xs font-semibold text-[#0B1E59] bg-[#F6F8FC] hover:bg-[#EDF1F8] border border-[#DCE3EF] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {profile?.photoURL || user.photoURL ? (
                  <img
                    src={profile?.photoURL || user.photoURL || ""}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <Shield className="w-3.5 h-3.5 text-[#1436A0] shrink-0" />
                )}
                <span className="max-w-[96px] truncate">
                  {profile?.displayName || user.displayName || user.email?.split("@")[0] || "Account"}
                </span>
                {!isVerified ? (
                  <>
                    <MailCheck className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
                    <span className="sr-only">(Email not verified)</span>
                  </>
                ) : isEditorialStaff ? (
                  <span className="sr-only">(Editorial staff)</span>
                ) : null}
                <ChevronDown className={`w-3.5 h-3.5 text-[#4C5B73] transition-transform ${accountMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 mt-2 w-60 rounded-lg bg-white border border-[#DCE3EF] shadow-[0_16px_36px_-14px_rgba(11,30,89,0.28)] py-1.5 z-50"
                >
                  <div className="px-3.5 py-2.5 border-b border-[#EDF1F8] space-y-1">
                    <p className="text-xs font-semibold text-[#0B1E59] truncate">
                      {profile?.displayName || user.displayName || "Member"}
                    </p>
                    <p className="text-[11px] text-[#4C5B73] truncate">{user.email}</p>
                    <div className="flex items-center gap-2 pt-0.5 text-[10px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-[#EDF1F8] text-[#1436A0] uppercase">
                        {role.replace("_", " ")}
                      </span>
                      {isVerified ? (
                        <span className="inline-flex items-center gap-0.5 text-[#0F6A3C]">
                          <UserCheck className="w-3 h-3" />
                          {topBar.verified}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[#B45309]">
                          <MailCheck className="w-3 h-3" />
                          {topBar.unverified}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      handleNavClick("admin");
                    }}
                    className="w-full px-3.5 py-2 text-start text-xs font-medium text-[#0F172A] hover:bg-[#F6F8FC] flex items-center gap-2"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#1436A0]" />
                    <span>{isEditorialStaff ? topBar.adminConsole : topBar.myAccount}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void logout();
                    }}
                    className="w-full px-3.5 py-2 text-start text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{topBar.signOut}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#1436A0] hover:bg-[#EDF1F8] border border-[#DCE3EF] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{topBar.signIn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onStartNewVerification();
              setMobileMenuOpen(false);
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] shadow-[0_6px_16px_-6px_rgba(234,88,12,0.55)] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.submitClaim}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#1436A0] hover:bg-[#EDF1F8] rounded-md transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DCE3EF] bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-start py-2.5 text-sm transition-colors ${
                  isActive
                    ? "font-semibold text-[#1436A0]"
                    : "text-[#4C5B73] hover:text-[#1436A0]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#DCE3EF] space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (user) {
                  handleNavClick("admin");
                } else {
                  onOpenAuth();
                }
              }}
              className="w-full py-2.5 px-4 text-xs font-semibold text-[#1436A0] bg-[#EDF1F8] rounded-md hover:bg-[#E1E8F4] transition-colors flex items-center justify-center gap-1.5"
            >
              {user ? (
                <>
                  <Shield className="w-3.5 h-3.5" />
                  <span>{profile?.displayName || user.email || "Account & Admin"}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{topBar.signInCreate}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onStartNewVerification();
                setMobileMenuOpen(false);
              }}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors"
            >
              {t.nav.submitClaim}
            </button>
            <PWAInstallButton
              variant="mobile"
              onClickComplete={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}
    </header>
  );
};
