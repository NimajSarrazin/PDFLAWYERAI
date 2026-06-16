import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { KeyRound, Mail, User } from "lucide-react";
import { cookies } from "next/headers";
import { getTranslations } from "@/lib/i18n";
import SubscriptionRetractionSettings from "@/Components/SubscriptionRetractionSettings";

const kindeIssuerUrl = process.env.KINDE_ISSUER_URL ?? "";

export default async function ProfilePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user) return null;

  const displayName =
    [user.given_name, user.family_name].filter(Boolean).join(" ") ||
    user.email ||
    "—";

  const changePasswordUrl = kindeIssuerUrl
    ? `${kindeIssuerUrl}/auth/forgot_password`
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {t("dashboard.profilePage.title")}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {t("dashboard.profilePage.subtitle")}
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>{t("dashboard.profilePage.accountTitle")}</CardTitle>
          <CardDescription>
            {t("dashboard.profilePage.accountDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <User className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">{t("dashboard.profilePage.name")}</p>
              <p className="mt-0.5 truncate text-foreground">{displayName}</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <Mail className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">{t("dashboard.profilePage.email")}</p>
              <p className="mt-0.5 truncate text-foreground">
                {user.email ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 border-t border-border pt-6">
            <div className="rounded-lg bg-muted p-2.5">
              <KeyRound className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">
                {t("dashboard.profilePage.password")}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("dashboard.profilePage.passwordHelp")}
              </p>
              {changePasswordUrl ? (
                <Button variant="outline" size="sm" className="mt-3" asChild>
                  <a
                    href={changePasswordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("dashboard.profilePage.changePassword")}
                  </a>
                </Button>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("dashboard.profilePage.passwordFallback")}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{t("dashboard.profilePage.subscription.title")}</CardTitle>
          <CardDescription>
            {t("dashboard.profilePage.subscription.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubscriptionRetractionSettings
            title={t("dashboard.profilePage.subscription.monthlyPlanTitle")}
            description={t("dashboard.profilePage.subscription.monthlyPlanDescription")}
            monthlyLabel={t("dashboard.profilePage.subscription.monthlyLabel")}
            autoRenewLabel={t("dashboard.profilePage.subscription.autoRenewLabel")}
            autoRenewHint={t("dashboard.profilePage.subscription.autoRenewHint")}
            retractationNotice={t("dashboard.profilePage.subscription.retractationNotice")}
            saveLabel={t("dashboard.profilePage.subscription.save")}
            savedLabel={t("dashboard.profilePage.subscription.saved")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
