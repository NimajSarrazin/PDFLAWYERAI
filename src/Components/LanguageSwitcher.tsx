"use client";

import { useLanguage } from "@/contexts/LanguageContext";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, localeNames, locales } = useLanguage();

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <Globe className="absolute left-2.5 h-4 w-4 text-muted-foreground pointer-events-none" aria-hidden />
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as Parameters<typeof setLocale>[0])}
        className="h-9 pl-9 pr-8 rounded-md border border-input bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer appearance-none hover:bg-accent/50 transition-colors"
        aria-label="Change language"
      >
        {locales.map((loc) => (
          <option key={loc} value={loc}>
            {localeNames[loc]}
          </option>
        ))}
      </select>
      <span className="absolute right-2 pointer-events-none text-muted-foreground text-xs">▼</span>
    </div>
  );
}
