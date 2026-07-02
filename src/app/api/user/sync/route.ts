import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { syncUser } from "@/lib/services/user";

export async function POST() {
  try {
    const user = await requireAuth();
    const result = await syncUser(user.id, user.email ?? "");
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
