import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { getTranslations } from "@/lib/i18n";
import { FilePen, Sparkles } from "lucide-react";
import Link from "next/link";
import { cookies } from "next/headers";

export default async function EditPdfPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  const features = [
    t("dashboard.editPdfPage.feature1"),
    t("dashboard.editPdfPage.feature2"),
    t("dashboard.editPdfPage.feature3"),
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:p-10">
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {t("dashboard.editPdfPage.title")}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {t("dashboard.editPdfPage.subtitle")}
      </p>

      <Card className="mt-8 border-dashed">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <FilePen className="h-7 w-7 text-primary" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700 dark:border-pink-900/50 dark:bg-pink-950/40 dark:text-pink-300">
            <Sparkles className="h-3.5 w-3.5" />
            {t("dashboard.editPdfPage.comingSoonBadge")}
          </span>
          <CardTitle className="mt-3 text-xl">
            {t("dashboard.editPdfPage.comingSoonTitle")}
          </CardTitle>
          <CardDescription className="max-w-md text-base">
            {t("dashboard.editPdfPage.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-border bg-muted/40 p-5">
            <p className="text-sm font-medium text-foreground">
              {t("dashboard.editPdfPage.featuresTitle")}
            </p>
            <ul className="mt-3 space-y-2">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("dashboard.editPdfPage.backToFiles")}{" "}
            <Link
              href="/dashboard"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("dashboard.sidebar.myFiles")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
