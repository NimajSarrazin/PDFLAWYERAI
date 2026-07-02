"use client";

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { type Locale, locales, localeNames } from "@/lib/i18n";

const LOCALE_COOKIE = "locale";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function getLocaleFromCookie(): Locale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : null;
  return value && locales.includes(value as Locale) ? (value as Locale) : "en";
}

function setLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${COOKIE_MAX_AGE};SameSite=Lax`;
}

type LanguageContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  localeNames: Record<Locale, string>;
  locales: readonly Locale[];
};

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children, initialLocale }: { children: ReactNode; initialLocale: Locale }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      setLocaleState(newLocale);
      setLocaleCookie(newLocale);
      if (typeof document !== "undefined") {
        document.documentElement.lang = newLocale;
      }
      router.refresh();
    },
    [router]
  );

  useEffect(() => {
    const cookieLocale = getLocaleFromCookie();
    setLocaleState((current) =>
      current === cookieLocale ? current : cookieLocale
    );
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, localeNames, locales }),
    [locale, setLocale]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
