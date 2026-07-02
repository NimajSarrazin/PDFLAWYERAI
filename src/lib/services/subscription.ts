import { db } from "@/db";
import { getBillingPlan } from "@/lib/billing";
import { stripe } from "@/lib/stripe";
import { ApiError } from "@/lib/api-auth";

export function getBaseUrl(req: Request) {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  return new URL(req.url).origin;
}

export async function createCheckoutSession(
  userId: string,
  email: string | null | undefined,
  planId: string,
  req: Request
) {
  const plan = getBillingPlan(planId);
  if (!plan) throw new ApiError(400, "Invalid planId");

  const dbUser = await db.user.findUnique({ where: { id: userId } });
  if (!dbUser) {
    throw new ApiError(404, "User record not found. Please re-authenticate.");
  }

  let customerId = dbUser.stripeCustomerId ?? undefined;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: email ?? undefined,
      metadata: { userId },
    });
    customerId = customer.id;
    await db.user.update({
      where: { id: userId },
      data: { stripeCustomerId: customerId },
    });
  }

  const baseUrl = getBaseUrl(req);
  const adaptivePricingEnabled = process.env.STRIPE_ENABLE_ADAPTIVE_PRICING === "true";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: customerId,
    success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/checkout/cancel`,
    line_items: [
      {
        price_data: {
          currency: plan.currency,
          product_data: { name: plan.name, description: plan.description },
          unit_amount: plan.amount,
        },
        quantity: 1,
      },
    ],
    metadata: { userId, planId: plan.id },
    ...(adaptivePricingEnabled ? { adaptive_pricing: { enabled: true } } : {}),
  });

  return { url: session.url };
}
