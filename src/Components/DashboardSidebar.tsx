"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, FileText, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";

type UserInfo = {
  id: string;
  email: string | null;
  given_name?: string | null;
  family_name?: string | null;
};

export function DashboardSidebar({ user }: { user: UserInfo }) {
  const pathname = usePathname();
  const { locale } = useLanguage();
  const t = getTranslations(locale);

  const navItems = [
    { href: "/dashboard", label: t("dashboard.sidebar.myFiles"), icon: FileText },
    { href: "/dashboard/profile", label: t("dashboard.sidebar.profile"), icon: User },
    { href: "/dashboard/support", label: t("dashboard.sidebar.support"), icon: HelpCircle },
  ] as const;

  const displayName =
    [user.given_name, user.family_name].filter(Boolean).join(" ") ||
    user.email ||
    t("dashboard.sidebar.accountFallback");

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-card">
      <div className="border-b border-border px-4 py-5">
        <p className="truncate text-sm font-medium text-foreground">
          {displayName}
        </p>
        {user.email && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {user.email}
          </p>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-3">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
