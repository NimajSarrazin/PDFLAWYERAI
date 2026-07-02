import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getFileWithUrl } from "@/lib/services/pdf";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const file = await getFileWithUrl(user.id, fileId);
    return NextResponse.json(file);
  } catch (err) {
    return handleApiError(err);
  }
}
