import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getUploadUsage } from "@/lib/services/upload";

export async function GET() {
  try {
    const user = await requireAuth();
    const usage = await getUploadUsage(user.id);
    return NextResponse.json(usage);
  } catch (err) {
    return handleApiError(err);
  }
}
