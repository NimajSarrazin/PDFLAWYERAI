import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { buttonVariants } from "@/Components/ui/button";
import Image from "next/image";
import { cookies } from "next/headers";
import { getTranslations } from "@/lib/i18n";

export default async function Home() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "en") as string;
  const t = getTranslations(locale);

  const steps = [
    {
      step: 1,
      title: t("home.step1Title"),
      description: (
        <>
          {t("home.step1Description")}{" "}
          <Link href="/pricing" className="text-pink-700 underline">
            {t("home.step1Link")}
          </Link>
          .
        </>
      ),
    },
    {
      step: 2,
      title: t("home.step2Title"),
      description: t("home.step2Description"),
    },
    {
      step: 3,
      title: t("home.step3Title"),
      description: t("home.step3Description"),
    },
  ];

  return (
    <>
      <MaxWidthWrapper className="flex flex-col items-center justify-center mb-12 mt-28 sm:mt-40">
        <div className="mx-auto mb-4 flex max-w-fit items-center justify-center space-x-2 overflow-hidden rounded-full border border-border bg-card px-7 py-2 shadow-md backdrop-blur transition-all hover:border-border/80 hover:bg-card/80">
          <p className="text-sm font-semibold text-foreground">🚀</p>
          <p className="text-sm font-semibold text-foreground">
            {t("home.badge")}
          </p>
        </div>
        <h1 className="max-w-4xl text-5xl font-bold text-foreground md:text-6xl lg:text-7xl">
          {t("home.title")} <span className="text-pink-700">{t("home.titleHighlight")}</span>
        </h1>
        <p className="mt-5 text-muted-foreground md:text-lg lg:text-xl max-w-2xl text-center">
          {t("home.subtitle")}{" "}
          <span className="font-bold text-pink-700">{t("home.subtitleHighlight")}</span>{" "}
          {t("home.subtitleSuffix")}
        </p>
        <Link
          href="/dashboard"
          target="_blank"
          className={buttonVariants({
            variant: "default",
            size: "lg",
            className: "mt-5",
          })}
        >
          {t("home.getStarted")}
          <ArrowRightIcon className="ml-2 h-5 w-5" />
        </Link>
      </MaxWidthWrapper>
      {/* value proposition section */}
      <div>
        <div className="relative isolate">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-40-z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
            <div
              style={{
                clipPath:
                  "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)"

              }}
              className="relative left-[calc(50%-11rem)] aspect-1155/678 w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-pink-700 to-pink-500 opacity-10 sm:left-[calc(50%-30rem)] sm:w-[72.20rem]"></div>
          </div>
          <div className="">
            <div className="mx-auto max-w-6xl px-6 lg:px-8 text-center">
              <div className="mt-16 flow-root sm:mt-24">
                <div className="-m-2 rounded-xl bg-gray-900/5 p-2 ring-1 ring-inset ring-gray-900/10 lg:-m-4 lg:rounded-2xl lg:p-4 ">
                  <Image className="rounded-md bg-white p-2 sm:p-8 md:p-20 shadow-2xl ring-1 ring-gray-900/10"
                    src='/dashboard-preview.png'
                    width={1364} height={866}
                    quality={100}
                    alt="Dashboard Preview" />
                </div>
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-40-z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
            <div
              style={{
                clipPath:
                  "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)"

              }}
              className="relative left-[calc(50%-13rem)] aspect-1155/678 w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-pink-700 to-pink-500 opacity-30 sm:left-[calc(50%-36rem)] sm:w-[72.20rem]"></div>
          </div>
        </div>
      </div>
      {/* features section */}
      <div className="mx-auto mb-32 mt-32 max-w-5xl sm:mt-56">

        <div className="mb-12 px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:max-w-4xl sm:text-center">
            <h2 className="mt-2 md:text-5xl font-bold tracking-tight text-foreground text-4xl">
              {t("home.featuresTitle")} <span className="text-pink-700">{t("home.titleHighlight")}</span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground sm:text-xl sm:leading-8">
              {t("home.featuresSubtitle")}
            </p>
          </div>
        </div>
        {/* STEPS SECTION */}
        <ol className="my-8 px-6 space-y-4 pt-8 md:flex md:space-x-12 md:space-y-0">
          {steps.map((item) => (
            <li key={item.step} className="md:flex-1">
              <div className="flex flex-col space-y-2 border-l-4 border-zinc-300 py-2 pl-4 md:border-t-2 md:border-l-0 md:pb-0 md:pl-0 md:pt-4">
                <span className="text-sm font-medium text-pink-600">
                  {t("home.step")} {item.step}
                </span>
                <span className="text-xl font-semibold">{item.title}</span>
                <span className="mt-2 text-zinc-700 dark:text-zinc-400">
                  {item.description}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <div className="mx-auto max-w-6xl px-6 lg:px-8 text-center">
          <div className="mt-16 flow-root sm:mt-24">
            <div className="-m-2 rounded-xl bg-gray-900/5 p-2 ring-1 ring-inset ring-gray-900/10 lg:-m-4 lg:rounded-2xl lg:p-4 ">
              <Image className="rounded-md bg-white p-2 sm:p-8 md:p-20 shadow-2xl ring-1 ring-gray-900/10"
                src='/file-upload-preview.png'
                width={1432} height={732} quality={100}
                alt="Uploading preview" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
