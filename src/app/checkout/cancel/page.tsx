import Link from "next/link";
import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import { buttonVariants } from "@/Components/ui/button";

export default function CheckoutCancelPage() {
  return (
    <MaxWidthWrapper className="mb-16 mt-20 sm:mt-24">
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Payment canceled
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          No charge was made. You can safely try again when ready.
        </p>
        <Link
          href="/pricing"
          className={buttonVariants({
            variant: "outline",
            className: "mt-6",
          })}
        >
          Back to pricing
        </Link>
      </div>
    </MaxWidthWrapper>
  );
}
