import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getUserMe } from "@/lib/services/user";

export async function GET() {
  try {
    const user = await requireAuth();
    const data = await getUserMe(user.id, user.email);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
