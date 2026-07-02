import { db } from "@/db";
import { getUserPlan, getUserUsage, formatFileSize } from "@/lib/subscription";
import { ApiError } from "@/lib/api-auth";

function normalizeEmail(email: string | null | undefined): string | null {
  const trimmed = email?.trim();
  return trimmed ? trimmed : null;
}

export async function ensureDbUser(userId: string, email?: string | null) {
  const existing = await db.user.findUnique({ where: { id: userId } });
  if (existing) return existing;

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new ApiError(
      404,
      "Account not set up. Please sign out and sign in again with an email address.",
      "NOT_FOUND"
    );
  }

  return db.user.create({
    data: { id: userId, email: normalizedEmail },
  });
}

export async function syncUser(userId: string, email: string | null | undefined) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new ApiError(
      400,
      "Email is required to set up your account.",
      "EMAIL_REQUIRED"
    );
  }

  await db.user.upsert({
    where: { id: userId },
    create: { id: userId, email: normalizedEmail },
    update: { email: normalizedEmail },
  });

  return { success: true as const };
}

export async function getUserMe(userId: string, email?: string | null) {
  const dbUser = await ensureDbUser(userId, email);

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
