import { db } from "@/db";
import { getUserPlan, getUserUsage, formatFileSize } from "@/lib/subscription";
import { ApiError } from "@/lib/api-auth";

export async function syncUser(userId: string, email: string) {
  const dbUser = await db.user.findFirst({ where: { id: userId } });
  if (!dbUser) {
    await db.user.create({ data: { id: userId, email } });
  }
  return { success: true as const };
}

export async function getUserMe(userId: string) {
  const dbUser = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      lifetimeSubscriber: true,
      stripePriceId: true,
      stripeCurrentPeriodEnd: true,
      stripeCustomerId: true,
    },
  });

  if (!dbUser) {
    throw new ApiError(404, "User not found", "NOT_FOUND");
  }

  const plan = await getUserPlan(userId);
  const usage = await getUserUsage(userId);

  return {
    id: dbUser.id,
    email: dbUser.email,
    plan: {
      tier: plan.tier,
      name: plan.name,
      maxFileSizeBytes: plan.maxFileSizeBytes,
      maxFileSizeLabel: formatFileSize(plan.maxFileSizeBytes),
      maxUploadsPerMonth: plan.maxUploadsPerMonth,
    },
    subscription: {
      lifetimeSubscriber: dbUser.lifetimeSubscriber,
      stripePriceId: dbUser.stripePriceId,
      stripeCurrentPeriodEnd: dbUser.stripeCurrentPeriodEnd,
    },
    usage: {
      uploadsThisMonth: usage.uploadsThisMonth,
      uploadsRemaining: usage.uploadsRemaining,
      totalDocuments: usage.totalDocuments,
      canUpload: usage.canUpload,
    },
  };
}
