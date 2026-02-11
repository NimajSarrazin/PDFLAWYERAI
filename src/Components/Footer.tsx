import MaxWidthWrapper from "./MaxWidthWrapper";
import Link from "next/link";
import { cookies } from "next/headers";
import { getTranslations } from "@/lib/i18n";

const Footer = async () => {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  const footerNav = [
    { label: t("footer.dashboard"), href: "/dashboard" },
    { label: t("footer.pricing"), href: "/pricing" },
    { label: t("footer.support"), href: "/dashboard/support" },
  ];

  const legalLinks = [
    { label: t("footer.legal"), href: "/legal" },
    { label: t("footer.cookies"), href: "/cookies" },
    { label: t("footer.terms"), href: "/terms" },
  ];

  return (
    <footer className="mt-auto border-t border-border bg-background/80">
      <MaxWidthWrapper className="py-10 md:py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex font-semibold text-foreground hover:opacity-90 transition-opacity w-fit"
          >
            <span className="text-lg">
              {t("common.brand")} <span className="text-pink-600">{t("common.brandHighlight")}</span>
            </span>
          </Link>

          {/* Nav */}
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {footerNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Legal row: Legal, Cookies, Terms */}
        <div className="mt-8 pt-8 border-t border-border flex flex-wrap items-center gap-x-6 gap-y-2">
          {legalLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {t("common.brand")} {t("common.brandHighlight")}. {t("footer.copyright")}
        </p>
      </MaxWidthWrapper>
    </footer>
  );
};

export default Footer;
