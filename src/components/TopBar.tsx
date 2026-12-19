import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import type { AppView } from "../types/esanad";

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartNewVerification: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: "verify", label: "Verify Claim" },
  { id: "archive", label: "Archive" },
  { id: "review", label: "Review Desk" },
  { id: "methodology", label: "Methodology" },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onStartNewVerification,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E5DFD5] no-print">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick("verify")}
          className="font-serif text-2xl font-semibold tracking-tight text-[#1A1918] whitespace-nowrap shrink-0 text-left hover:text-[#1B365D] transition-colors"
        >
          ESANAD Check
        </button>

        {/* Zone 2: Clean typographic navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5E5A54]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? "text-[#1A1918] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-[21px] after:h-[2px] after:bg-[#1B365D]"
                    : "hover:text-[#1A1918]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onStartNewVerification();
              setMobileMenuOpen(false);
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors whitespace-nowrap shrink-0"
          >
            Submit Claim
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1A1918] hover:bg-[#F3EFE8] rounded-md transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DFD5] bg-[#FBF9F5] px-6 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-left py-2.5 text-sm transition-colors ${
                  isActive
                    ? "font-semibold text-[#1B365D]"
                    : "text-[#5E5A54] hover:text-[#1A1918]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E5DFD5]">
            <button
              type="button"
              onClick={() => {
                onStartNewVerification();
                setMobileMenuOpen(false);
              }}
              className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors"
            >
              Submit Claim
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
