import MaxWidthWrapper from "./MaxWidthWrapper";
import Link from "next/link";
import {
  LoginLink,
  RegisterLink,
  LogoutLink,
} from "@kinde-oss/kinde-auth-nextjs/components";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { Button } from "@/Components/ui/button";
import { buttonVariants } from "@/Components/ui/button";
import { MobileNav } from "./MobileNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { cookies } from "next/headers";
import { getTranslations } from "@/lib/i18n";

const Navbar = async () => {
  const { isAuthenticated: checkAuth } = await getKindeServerSession();
  const isAuthenticated = checkAuth ? await checkAuth() : false;
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  return (
    <nav className="sticky h-14 inset-x-0 top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <MaxWidthWrapper>
        <div className="flex h-14 items-center justify-between">
          <Link href="/" className="flex z-40 font-semibold">
            <span className="text-xl">
              {t("common.brand")} <span className="text-pink-600">{t("common.brandHighlight")}</span>
            </span>
          </Link>

          {/* Desktop navigation - hidden on mobile */}
          <div className="hidden md:flex items-center gap-6">
            <LanguageSwitcher />
            <Link
              href="/pricing"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {t("nav.pricing")}
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {t("nav.dashboard")}
                </Link>
                <LogoutLink postLogoutRedirectURL="/logout-callback">
                  <Button variant="ghost" size="sm">
                    {t("nav.logOut")}
                  </Button>
                </LogoutLink>
              </>
            ) : (
              <>
                <LoginLink>
                  <Button variant="ghost" size="sm">
                    {t("nav.signIn")}
                  </Button>
                </LoginLink>
                <RegisterLink>
                  <Button size="sm">{t("nav.getStarted")}</Button>
                </RegisterLink>
              </>
            )}
          </div>

          {/* Mobile navigation */}
          <div className="md:hidden flex items-center gap-2">
            <LanguageSwitcher className="shrink-0" />
            <MobileNav
              isAuthenticated={!!isAuthenticated}
              labels={{
                menu: t("nav.menu"),
                pricing: t("nav.pricing"),
                dashboard: t("nav.dashboard"),
                logOut: t("nav.logOut"),
                signIn: t("nav.signIn"),
                getStarted: t("nav.getStarted"),
              }}
            />
          </div>
        </div>
      </MaxWidthWrapper>
    </nav>
  );
};

export default Navbar;
