import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { db } from "@/db";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing stripe signature or webhook secret." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    const payload = await req.text();
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    console.error("[stripe/webhook] Signature verification failed", error);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const planId = session.metadata?.planId;
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : null;

        if (userId) {
          const existingEvent = await db.billingEvent.findUnique({
            where: { stripeEventId: event.id },
            select: { id: true },
          });
          if (existingEvent) break;

          let periodEnd: Date | undefined;
          if (planId === "pro_monthly") {
            periodEnd = new Date();
            periodEnd.setMonth(periodEnd.getMonth() + 1);
          } else if (planId === "pro_yearly") {
            periodEnd = new Date();
            periodEnd.setFullYear(periodEnd.getFullYear() + 1);
          }

          await db.$transaction([
            db.user.update({
            where: { id: userId },
            data: {
              stripeCustomerId: customerId ?? undefined,
              stripePriceId: planId ?? undefined,
              stripeCurrentPeriodEnd: periodEnd ?? null,
              lifetimeSubscriber: planId === "lifetime" ? true : undefined,
            },
            }),
            db.billingEvent.create({
              data: {
                userId,
                stripeEventId: event.id,
                stripeCheckoutSessionId: session.id,
                eventType: event.type,
                payload: event as unknown as Prisma.JsonObject,
              },
            }),
          ]);
        }
        break;
      }
      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.warn("[stripe/webhook] Checkout payment failed", {
          sessionId: session.id,
        });
        break;
      }
      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[stripe/webhook] Handler failed", error);
    return NextResponse.json(
      { error: "Webhook handler failed." },
      { status: 500 }
    );
  }
}
