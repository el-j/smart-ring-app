/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from "react";
import {
  getTranslation,
  translateSourceKey,
  translateColumnName,
  translateSleepPhase,
  translateSportType,
  translateGender,
  type Locale
} from "../utils/i18n";

interface TranslationContextProps {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  tSourceKey: (key: string) => string;
  tColumn: (col: string) => string;
  tSleepPhase: (phase: string) => string;
  tSportType: (sport: string) => string;
  tGender: (gender: string) => string;
}

const TranslationContext = createContext<TranslationContextProps | undefined>(undefined);

const getInitialLocale = (): Locale => {
  const stored = localStorage.getItem("app_lang");
  if (stored === "de" || stored === "en" || stored === "fr" || stored === "es") {
    return stored;
  }
  const browserLang = typeof navigator !== "undefined" ? navigator.language.split("-")[0] : "en";
  if (browserLang === "de" || browserLang === "fr" || browserLang === "es") {
    return browserLang;
  }
  return "en";
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem("app_lang", newLocale);
  }, []);

  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    return getTranslation(locale, key, params);
  }, [locale]);

  const tSourceKey = useCallback((key: string): string => {
    return translateSourceKey(key, locale);
  }, [locale]);

  const tColumn = useCallback((col: string): string => {
    return translateColumnName(col, locale);
  }, [locale]);

  const tSleepPhase = useCallback((phase: string): string => {
    return translateSleepPhase(phase, locale);
  }, [locale]);

  const tSportType = useCallback((sport: string): string => {
    return translateSportType(sport, locale);
  }, [locale]);

  const tGender = useCallback((gender: string): string => {
    return translateGender(gender, locale);
  }, [locale]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      tSourceKey,
      tColumn,
      tSleepPhase,
      tSportType,
      tGender
    }),
    [locale, setLocale, t, tSourceKey, tColumn, tSleepPhase, tSportType, tGender]
  );

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = (): TranslationContextProps => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return context;
};
