import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { getTranslations } from "@/lib/i18n";
import { BookOpen, CircleHelp } from "lucide-react";
import Link from "next/link";
import { cookies } from "next/headers";

const GUIDE_COUNT = 3;
const FAQ_COUNT = 8;

export default async function FaqPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  const guides = Array.from({ length: GUIDE_COUNT }, (_, i) => ({
    title: t(`dashboard.faqPage.guide${i + 1}Title`),
    description: t(`dashboard.faqPage.guide${i + 1}Description`),
  }));

  const faqItems = Array.from({ length: FAQ_COUNT }, (_, i) => ({
    question: t(`dashboard.faqPage.q${i + 1}`),
    answer: t(`dashboard.faqPage.a${i + 1}`),
  }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {t("dashboard.faqPage.title")}
      </h1>
      <p className="mt-1 text-muted-foreground">{t("dashboard.faqPage.subtitle")}</p>

      <Card className="mt-8">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-muted-foreground" />
            <CardTitle>{t("dashboard.faqPage.guidesTitle")}</CardTitle>
          </div>
          <CardDescription>{t("dashboard.faqPage.guidesSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {guides.map((guide, index) => (
            <div
              key={guide.title}
              className={index > 0 ? "border-t border-border pt-6" : undefined}
            >
              <p className="text-sm font-medium text-foreground">
                {index + 1}. {guide.title}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{guide.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CircleHelp className="h-5 w-5 text-muted-foreground" />
            <CardTitle>{t("dashboard.faqPage.faqTitle")}</CardTitle>
          </div>
          <CardDescription>{t("dashboard.faqPage.faqSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {faqItems.map((item) => (
            <details
              key={item.question}
              className="group rounded-lg border border-border px-4 py-3 open:bg-muted/30"
            >
              <summary className="cursor-pointer list-none text-sm font-medium text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {item.question}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </CardContent>
      </Card>

      <p className="mt-8 text-sm text-muted-foreground">
        {t("dashboard.faqPage.stillNeedHelp")}{" "}
        <Link
          href="/dashboard/support"
          className="text-primary underline-offset-4 hover:underline"
        >
          {t("dashboard.faqPage.contactSupport")}
        </Link>
      </p>
    </div>
  );
}
