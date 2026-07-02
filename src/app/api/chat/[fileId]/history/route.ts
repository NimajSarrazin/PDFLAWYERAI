import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getChatHistory } from "@/lib/services/chat";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const data = await getChatHistory(user.id, fileId);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
