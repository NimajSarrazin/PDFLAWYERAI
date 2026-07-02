import { cookies } from "next/headers";
import { Wrench } from "lucide-react";
import { getTranslations } from "@/lib/i18n";

export const metadata = {
  title: "Maintenance | PDF Lawyer AI",
  robots: { index: false, follow: false },
};

export default async function MaintenancePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "fr") as string;
  const t = getTranslations(locale);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <div className="mx-auto w-full max-w-lg text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
          <Wrench className="h-8 w-8 text-primary" aria-hidden />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {t("maintenance.title")}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          {t("maintenance.description")}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          {t("maintenance.thanks")}
        </p>
        <p className="mt-2 text-sm font-medium text-foreground">
          {t("maintenance.contact")}{" "}
          <a
            href="mailto:support@pdflawyerai.com"
            className="text-primary underline-offset-4 hover:underline"
          >
            support@pdflawyerai.com
          </a>
        </p>
      </div>
    </div>
  );
}
