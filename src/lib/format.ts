import { formatFileSize } from "@/lib/subscription";

export { formatFileSize };

const localeMap: Record<string, string> = {
  en: "en-US",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
  ko: "ko-KR",
  ja: "ja-JP",
};

export function formatFileDate(d: Date | string, locale = "en"): string {
  const intlLocale = localeMap[locale] ?? "en-US";
  return new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(d));
}
