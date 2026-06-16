"use client";

import { useMemo, useState } from "react";
import { Button } from "@/Components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { cn } from "@/lib/utils";
import { getPublicBillingPlans } from "@/lib/billing";

type CheckoutSessionResponse = { url?: string; error?: string };

function centsToCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

export default function CheckoutForm({ planId }: { planId: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const plans = useMemo(() => getPublicBillingPlans(), []);
  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === planId) ?? plans[0],
    [plans, planId]
  );

  async function onStartCheckout() {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const response = await fetch("/api/stripe/checkout-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = (await response.json()) as CheckoutSessionResponse;
      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Unable to create checkout session.");
      }
      window.location.assign(data.url);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Checkout session failed."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Card className={cn("mx-auto w-full max-w-2xl border-border bg-card")}>
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl">Complete your purchase with Stripe</CardTitle>
        {selectedPlan && (
          <p className="text-sm text-muted-foreground">
            {selectedPlan.name} -{" "}
            {centsToCurrency(selectedPlan.amount, selectedPlan.currency)}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          You will be redirected to Stripe Checkout where card, Apple Pay, and Google Pay
          are securely handled.
        </p>
        {errorMessage && (
          <p className="rounded-md border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-600">
            {errorMessage}
          </p>
        )}
        <Button
          type="button"
          className="w-full bg-pink-600 text-white hover:bg-pink-700"
          onClick={onStartCheckout}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Redirecting..." : "Proceed to Stripe Checkout"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Stripe-hosted checkout reduces PCI scope and maintenance effort.
        </p>
      </CardContent>
    </Card>
  );
}
