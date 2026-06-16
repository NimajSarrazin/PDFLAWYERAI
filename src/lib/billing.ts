export type BillingPlanId = "pro_monthly" | "pro_yearly" | "lifetime";

type BillingPlan = {
  id: BillingPlanId;
  name: string;
  description: string;
  amount: number;
  currency: "usd";
  mode: "payment";
};

const plans: Record<BillingPlanId, BillingPlan> = {
  pro_monthly: {
    id: "pro_monthly",
    name: "Pro Monthly",
    description: "Full access to PDF Lawyer AI billed monthly.",
    amount: 1900,
    currency: "usd",
    mode: "payment",
  },
  pro_yearly: {
    id: "pro_yearly",
    name: "Pro Yearly",
    description: "Full access to PDF Lawyer AI billed yearly.",
    amount: 15900,
    currency: "usd",
    mode: "payment",
  },
  lifetime: {
    id: "lifetime",
    name: "Lifetime",
    description: "One-time payment for lifetime access.",
    amount: 39900,
    currency: "usd",
    mode: "payment",
  },
};

export function getBillingPlan(planId: string): BillingPlan | null {
  if (!(planId in plans)) return null;
  return plans[planId as BillingPlanId];
}

export function getPublicBillingPlans() {
  return Object.values(plans).map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    amount: plan.amount,
    currency: plan.currency,
  }));
}
