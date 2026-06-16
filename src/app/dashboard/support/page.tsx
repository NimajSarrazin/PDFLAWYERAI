import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { getTranslations } from "@/lib/i18n";
import { Mail, MessageCircle } from "lucide-react";
import Link from "next/link";
import { cookies } from "next/headers";

export default async function SupportPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {t("dashboard.supportPage.title")}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {t("dashboard.supportPage.subtitle")}
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>{t("dashboard.supportPage.contactTitle")}</CardTitle>
          <CardDescription>
            {t("dashboard.supportPage.contactDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-muted p-2.5">
              <Mail className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">{t("dashboard.supportPage.email")}</p>
              <p className="mt-0.5 text-foreground">
                <a
                  href="mailto:support@pdflawyerai.com"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  support@pdflawyerai.com
                </a>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("dashboard.supportPage.emailResponseTime")}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 border-t border-border pt-6">
            <div className="rounded-lg bg-muted p-2.5">
              <MessageCircle className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-muted-foreground">{t("dashboard.supportPage.helpTitle")}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("dashboard.supportPage.helpDescription")}
              </p>
              <Link
                href="/dashboard/faq"
                className="mt-2 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("dashboard.supportPage.helpCenterLink")}
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
