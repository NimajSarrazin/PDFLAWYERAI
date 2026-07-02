/**
 * Contrôle d'accès pour l'éditeur PDF.
 * Seuls les abonnés lifetime (tier `life`) peuvent modifier et exporter des PDF.
 */
import { getUserPlan } from "@/lib/subscription";

/** Vérifie si l'utilisateur possède un abonnement lifetime actif. */
export async function isLifetimeSubscriber(userId: string): Promise<boolean> {  const plan = await getUserPlan(userId);
  return plan.tier === "life";
}
