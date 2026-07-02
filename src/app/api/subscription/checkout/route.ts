import { NextResponse } from "next/server";
import { requireAuth, handleApiError, ApiError } from "@/lib/api-auth";
import { createCheckoutSession } from "@/lib/services/subscription";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = (await req.json()) as { planId?: string };
    if (!body.planId) {
      throw new ApiError(400, "Missing planId");
    }
    const result = await createCheckoutSession(user.id, user.email, body.planId, req);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
