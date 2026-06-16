import MaxWidthWrapper from "@/Components/MaxWidthWrapper";
import CheckoutForm from "@/Components/checkout-form";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;
  const planId = params.plan ?? "pro_monthly";

  return (
    <MaxWidthWrapper className="mb-16 mt-16 sm:mt-24">
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Fast Stripe Checkout
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Pay with card, Apple Pay, or Google Pay via Stripe Checkout Sessions.
        </p>
      </div>
      <CheckoutForm planId={planId} />
    </MaxWidthWrapper>
  );
}
