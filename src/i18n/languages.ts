export type LanguageCode = "en" | "ar" | "fr" | "ha" | "yo" | "ig";

export interface LanguageMeta {
  code: LanguageCode;
  shortCode: string;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: "en", shortCode: "EN", nativeName: "English", englishName: "English", dir: "ltr" },
  { code: "ar", shortCode: "AR", nativeName: "العربية", englishName: "Arabic", dir: "rtl" },
  { code: "fr", shortCode: "FR", nativeName: "Français", englishName: "French", dir: "ltr" },
  { code: "ha", shortCode: "HA", nativeName: "Hausa", englishName: "Hausa", dir: "ltr" },
  { code: "yo", shortCode: "YO", nativeName: "Yorùbá", englishName: "Yoruba", dir: "ltr" },
  { code: "ig", shortCode: "IG", nativeName: "Igbo", englishName: "Igbo", dir: "ltr" },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageMeta> = SUPPORTED_LANGUAGES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LanguageCode, LanguageMeta>
);

export function isLanguageCode(value: unknown): value is LanguageCode {
  return (
    value === "en" ||
    value === "ar" ||
    value === "fr" ||
    value === "ha" ||
    value === "yo" ||
    value === "ig"
  );
}
