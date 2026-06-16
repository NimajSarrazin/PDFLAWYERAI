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

export function getMonthKey(d: Date | string): string {
  const date = new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string, locale = "en"): string {
  const [year, month] = monthKey.split("-").map(Number);
  const intlLocale = localeMap[locale] ?? "en-US";
  return new Intl.DateTimeFormat(intlLocale, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export function groupFilesByMonth<T extends { createdAt: Date | string }>(
  files: T[]
): { monthKey: string; files: T[] }[] {
  const map = new Map<string, T[]>();
  for (const file of files) {
    const key = getMonthKey(file.createdAt);
    const list = map.get(key) ?? [];
    list.push(file);
    map.set(key, list);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([monthKey, monthFiles]) => ({ monthKey, files: monthFiles }));
}
