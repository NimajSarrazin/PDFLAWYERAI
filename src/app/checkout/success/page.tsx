import Link from "next/link";
import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import { buttonVariants } from "@/Components/ui/button";

export default function CheckoutSuccessPage() {
  return (
    <MaxWidthWrapper className="mb-16 mt-20 sm:mt-24">
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Payment successful
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Your payment is confirmed and your access is being updated.
        </p>
        <Link
          href="/dashboard"
          className={buttonVariants({
            className: "mt-6 bg-pink-600 text-white hover:bg-pink-700",
          })}
        >
          Go to dashboard
        </Link>
      </div>
    </MaxWidthWrapper>
  );
}
