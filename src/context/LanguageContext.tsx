import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type LanguagePreference = "en" | "hi" | "ja" | "ko" | "es" | "fr" | "any";

export interface LanguageOption {
  code: LanguagePreference;
  name: string;
  flag: string;
  color: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "any", name: "Any Language", flag: "🌐", color: "from-zinc-600 to-zinc-700" },
  { code: "en", name: "English", flag: "🇬🇧", color: "from-blue-600 to-blue-800" },
  { code: "hi", name: "Hindi", flag: "🇮🇳", color: "from-orange-500 to-red-600" },
  { code: "ja", name: "Japanese", flag: "🇯🇵", color: "from-pink-500 to-red-500" },
  { code: "ko", name: "Korean", flag: "🇰🇷", color: "from-purple-500 to-pink-600" },
  { code: "es", name: "Spanish", flag: "🇪🇸", color: "from-yellow-500 to-red-600" },
  { code: "fr", name: "French", flag: "🇫🇷", color: "from-blue-500 to-red-500" },
];

interface LanguageContextValue {
  preferredLanguage: LanguagePreference;
  setPreferredLanguage: (lang: LanguagePreference) => void;
  showLanguagePicker: boolean;
  setShowLanguagePicker: (show: boolean) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = "flikq_language_preference_v1";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [preferredLanguage, setPreferredLanguageState] = useState<LanguagePreference>(() => {
    if (typeof window === "undefined") return "any";
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && LANGUAGE_OPTIONS.some((o) => o.code === stored)) {
        return stored as LanguagePreference;
      }
    } catch {
      // ignore
    }
    return "any";
  });

  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, preferredLanguage);
    } catch {
      // ignore
    }
  }, [preferredLanguage]);

  const setPreferredLanguage = (lang: LanguagePreference) => {
    setPreferredLanguageState(lang);
  };

  return (
    <LanguageContext.Provider
      value={{
        preferredLanguage,
        setPreferredLanguage,
        showLanguagePicker,
        setShowLanguagePicker,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
