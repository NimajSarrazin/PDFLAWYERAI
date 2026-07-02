import { db } from "@/db";

export type PlanTier = "basic" | "pro" | "life";

export type PlanLimits = {
  tier: PlanTier;
  name: string;
  maxFileSizeBytes: number;
  maxUploadsPerMonth: number | null;
  maxAiQuestionsPerMonth: number | null;
  maxQuestionsPerDocument: number | null;
};

const PLAN_LIMITS: Record<PlanTier, Omit<PlanLimits, "tier">> = {
  basic: {
    name: "Basic",
    maxFileSizeBytes: 10 * 1024 * 1024,
    maxUploadsPerMonth: 3,
    maxAiQuestionsPerMonth: 50,
    maxQuestionsPerDocument: 5,
  },
  pro: {
    name: "Pro",
    maxFileSizeBytes: 25 * 1024 * 1024,
    maxUploadsPerMonth: 50,
    maxAiQuestionsPerMonth: null,
    maxQuestionsPerDocument: 30,
  },
  life: {
    name: "Life",
    maxFileSizeBytes: 50 * 1024 * 1024,
    maxUploadsPerMonth: null,
    maxAiQuestionsPerMonth: null,
    maxQuestionsPerDocument: null,
  },
};

const PRO_PLAN_IDS = new Set(["pro_monthly", "pro_yearly"]);
const ADMIN_LIFE_EMAILS = new Set([
  "sarrazin.benjamin.pro@gmail.com",
  "jojoan0@icloud.com",
]);

function resolveTierFromPriceId(priceId: string | null | undefined): PlanTier {
  if (!priceId) return "basic";
  if (priceId === "lifetime") return "life";
  if (PRO_PLAN_IDS.has(priceId)) return "pro";
  return "basic";
}

export function getPlanLimits(tier: PlanTier): PlanLimits {
  return { tier, ...PLAN_LIMITS[tier] };
}

export async function getUserPlan(userId: string): Promise<PlanLimits> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      lifetimeSubscriber: true,
      stripePriceId: true,
      stripeCurrentPeriodEnd: true,
    },
  });

  if (!user) return getPlanLimits("basic");
  if (user.lifetimeSubscriber) return getPlanLimits("life");
  if (ADMIN_LIFE_EMAILS.has(user.email.toLowerCase())) {
    return getPlanLimits("life");
  }

  const tier = resolveTierFromPriceId(user.stripePriceId);

  if (tier === "pro" && user.stripeCurrentPeriodEnd) {
    if (user.stripeCurrentPeriodEnd < new Date()) {
      return getPlanLimits("basic");
    }
  }

  return getPlanLimits(tier);
}

export function getMonthStart(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export async function countMonthlyUploads(userId: string): Promise<number> {
  return db.file.count({
    where: {
      userId,
      createdAt: { gte: getMonthStart() },
    },
  });
}

export type UsageSummary = {
  plan: PlanLimits;
  uploadsThisMonth: number;
  uploadsRemaining: number | null;
  totalDocuments: number;
  canUpload: boolean;
};

export async function getUserUsage(userId: string): Promise<UsageSummary> {
  const [plan, uploadsThisMonth, totalDocuments] = await Promise.all([
    getUserPlan(userId),
    countMonthlyUploads(userId),
    db.file.count({ where: { userId, deletedAt: null } }),
  ]);

  const uploadsRemaining =
    plan.maxUploadsPerMonth === null
      ? null
      : Math.max(0, plan.maxUploadsPerMonth - uploadsThisMonth);

  const canUpload =
    plan.maxUploadsPerMonth === null || uploadsThisMonth < plan.maxUploadsPerMonth;

  return {
    plan,
    uploadsThisMonth,
    uploadsRemaining,
    totalDocuments,
    canUpload,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
}

export type UploadValidationResult =
  | { ok: true }
  | { ok: false; error: string; code: "quota_exceeded" | "file_too_large" };

export async function validateUpload(
  userId: string,
  fileSize: number
): Promise<UploadValidationResult> {
  const usage = await getUserUsage(userId);
  const { plan } = usage;

  if (!usage.canUpload) {
    return {
      ok: false,
      code: "quota_exceeded",
      error: `Monthly upload limit reached (${plan.maxUploadsPerMonth} PDFs/month on ${plan.name} plan).`,
    };
  }

  if (fileSize > plan.maxFileSizeBytes) {
    return {
      ok: false,
      code: "file_too_large",
      error: `File too large (max ${formatFileSize(plan.maxFileSizeBytes)} on ${plan.name} plan).`,
    };
  }

  return { ok: true };
}
