import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import de from "@/messages/de.json";
import es from "@/messages/es.json";
import ko from "@/messages/ko.json";
import ja from "@/messages/ja.json";

export const locales = ["en", "fr", "de", "es", "ko", "ja"] as const;
export type Locale = (typeof locales)[number];

const messages: Record<Locale, typeof en> = { en, fr, de, es, ko, ja };

function getNested(obj: unknown, path: string): string | undefined {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : undefined;
}

export function getTranslations(locale: string) {
  const validLocale = locales.includes(locale as Locale) ? (locale as Locale) : "en";
  const msg = messages[validLocale];
  return function t(key: string, params?: Record<string, string | number>): string {
    let value = getNested(msg, key) ?? getNested(en, key) ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return value;
  };
}

export function getMessages(locale: string): typeof en {
  const validLocale = locales.includes(locale as Locale) ? (locale as Locale) : "en";
  return messages[validLocale];
}

export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
  ko: "한국어",
  ja: "日本語",
};
