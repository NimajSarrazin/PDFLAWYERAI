import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getFileProcessedStatus } from "@/lib/services/pdf";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const status = await getFileProcessedStatus(user.id, fileId);
    return NextResponse.json(status);
  } catch (err) {
    return handleApiError(err);
  }
}
