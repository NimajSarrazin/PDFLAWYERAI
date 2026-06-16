import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";
import { buttonVariants } from "@/Components/ui/button";
import { CheckIcon, CreditCard, Wallet } from "lucide-react";
import { cookies } from "next/headers";
import { getTranslations, getMessages } from "@/lib/i18n";

const planConfigs = [
  {
    key: "basic" as const,
    price: { monthly: 0, yearly: 0 },
    planId: null,
    ctaKey: "getStartedFree" as const,
    href: "/dashboard",
    highlighted: false,
    badge: null as string | null,
  },
  {
    key: "pro" as const,
    price: { monthly: 19, yearly: 159 },
    planId: "pro_monthly",
    ctaKey: "startFreeTrial" as const,
    href: "/checkout?plan=pro_monthly",
    highlighted: true,
    badge: null as string | null,
  },
  {
    key: "life" as const,
    price: { monthly: null as number | null, yearly: 399 },
    planId: "lifetime",
    ctaKey: "getLifetimeAccess" as const,
    href: "/checkout?plan=lifetime",
    highlighted: false,
    badge: "bestValue" as string | null,
  },
];

export default async function PricingPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);
  const messages = getMessages(locale);

  const plans = planConfigs.map((config) => {
    const planContent = messages.pricing.plans[config.key];
    return {
      name: planContent.name,
      description: planContent.description,
      features: planContent.features,
      price: config.price,
      planId: config.planId,
      cta: t(`pricing.${config.ctaKey}`),
      href: config.href,
      highlighted: config.highlighted,
      badge: config.badge ? t(`pricing.${config.badge}`) : null,
    };
  });

  return (
    <MaxWidthWrapper className="mb-24 mt-28 sm:mt-40">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
          {t("pricing.title")} <span className="text-pink-700">{t("pricing.titleHighlight")}</span>
        </h1>
        <p className="mt-4 text-lg text-muted-foreground sm:text-xl max-w-2xl mx-auto">
          {t("pricing.subtitle")}
        </p>
      </div>

      <div className="mt-16 grid gap-8 lg:grid-cols-3 lg:gap-6">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col rounded-2xl border p-8 shadow-lg transition-all ${
              plan.highlighted
                ? "border-pink-500 bg-pink-50/50 dark:bg-pink-950/20 ring-2 ring-pink-500/30"
                : "border-border bg-card"
            }`}
          >
            {plan.badge && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="rounded-full bg-pink-600 px-3 py-1 text-xs font-semibold text-white">
                  {plan.badge}
                </span>
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-foreground">
                {plan.name}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {plan.description}
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                {plan.price.monthly !== null ? (
                  <>
                    <span className="text-4xl font-bold text-foreground">
                      ${plan.price.monthly}
                    </span>
                    <span className="text-muted-foreground">{t("pricing.perMonth")}</span>
                    {plan.price.yearly > 0 && (
                      <span className="ml-2 text-sm text-muted-foreground">
                        {t("pricing.orPerYear")} ${plan.price.yearly}{t("pricing.perYear")}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-4xl font-bold text-foreground">
                      ${plan.price.yearly}
                    </span>
                    <span className="text-muted-foreground"> {t("pricing.oneTime")}</span>
                  </>
                )}
              </div>
              {plan.price.monthly !== null && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("pricing.monthlyAutoRenewNotice")}
                </p>
              )}
              <ul className="mt-8 space-y-4">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-muted-foreground"
                  >
                    <CheckIcon className="h-5 w-5 shrink-0 text-pink-600" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={plan.href}
              className={buttonVariants({
                variant: plan.highlighted ? "default" : "outline",
                size: "lg",
                className: `mt-8 w-full ${
                  plan.highlighted
                    ? "bg-pink-600 hover:bg-pink-700 text-white"
                    : ""
                }`,
              })}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-xl font-semibold text-foreground">
          {t("pricing.paymentMethodsTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("pricing.paymentMethodsSubtitle")}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
            <CreditCard className="h-4 w-4 text-pink-600" />
            <span>{t("pricing.payWithStripe")}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
            <Wallet className="h-4 w-4 text-pink-600" />
            <span>{t("pricing.payWithApplePay")}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
            <Wallet className="h-4 w-4 text-pink-600" />
            <span>{t("pricing.payWithGooglePay")}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {t("pricing.paymentMethodsLegal")}
        </p>
      </div>

      <p className="mt-12 text-center text-sm text-muted-foreground">
        {t("pricing.guarantee")}
      </p>
    </MaxWidthWrapper>
  );
}
