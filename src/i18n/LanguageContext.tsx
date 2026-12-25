import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  isLanguageCode,
  LANGUAGE_MAP,
  type LanguageCode,
  type LanguageMeta,
} from "./languages";
import { TRANSLATIONS, type TranslationBundle } from "./translations";

const LANGUAGE_STORAGE_KEY = "esanad_check_language_v1";

interface LanguageContextValue {
  language: LanguageCode;
  languageMeta: LanguageMeta;
  setLanguage: (code: LanguageCode) => void;
  t: TranslationBundle;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguageCode(saved)) return saved;
  } catch {
    // Ignore storage read errors
  }
  return "en";
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(loadInitialLanguage);

  const languageMeta = LANGUAGE_MAP[language];
  const isRtl = languageMeta.dir === "rtl";

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = languageMeta.dir;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language, languageMeta.dir]);

  const setLanguage = (code: LanguageCode) => {
    setLanguageState(code);
  };

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      languageMeta,
      setLanguage,
      t: TRANSLATIONS[language],
      isRtl,
    }),
    [language, languageMeta, isRtl]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
